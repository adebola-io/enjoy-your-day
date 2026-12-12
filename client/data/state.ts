import BullseyeIcon from '#/components/icons/bullseye';
import CompassIcon from '#/components/icons/compass';
import MountainIcon from '#/components/icons/mountain';
import type { IconProps } from '#/components/icons/props';
import type { GoalStateSerialized } from '#/data/entities';
import { persisted } from '#/library/storage';
import { getRandomMorningTime, setMetaTheme } from '#/library/utils';
import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { Temporal } from 'temporal-polyfill';
import * as stored from './stored-values';

export const DATE_UPDATE_INTERVAL = 1000 * 30; // updates every 30 seconds.
export const LOCALSTORAGE_KEYS = {
  selectedCategories: 'selected-categories',
  appLoadingState: 'app-loading-state',
  involvementLevel: 'involvement-level',
  goalsForTheDay: 'goals-for-the-day',
  /** Legacy: days waiting to be saved, from before `pendingHistory`. */
  goalsForTheDayCache: 'goals-for-the-day-cache',
  pendingHistory: 'pending-history',
  lastLoadedChunk: 'last-loaded-chunk',
  username: 'username',
  goalsForTheDayDateStamp: 'goals-for-the-day-date-stamp',
  notificationsEnabled: 'notifications-enabled',
  morningTime: 'morning-time',
  themeColor: 'theme-color',
  selectedFont: 'selected-font',
} as const;

export type AppSetupState = 'setup' | 'done';
export type ThemeColor = 'Light' | 'Dark' | 'System';
export type FontFamily = 'System' | 'Inter' | 'Cursive' | 'SchibstedGrotesk';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening';
export type IconComponent = (props: IconProps) => JSX.Template;

/** A finished day whose goals still have to be written to the database. */
export interface PendingDay {
  date: string;
  goalStates: GoalStateSerialized[];
}

export interface MorningTime {
  hours: number;
  minutes: number;
}

export const DEFAULT_THEME: ThemeColor = 'Light';
export const DEFAULT_FONT: FontFamily = 'Inter';

/** Today's date in the user's time zone, as `YYYY-MM-DD`. */
/** The local calendar date of `date`, as YYYY-MM-DD. */
export function toDayString(date: Date) {
  return Temporal.PlainDate.from({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  }).toString();
}

/**
 * Today's local date, as YYYY-MM-DD. Read from `Date`, like the live clock
 * the screens follow, so both always agree on what day it is.
 */
export function getToday() {
  return toDayString(new Date());
}

const involvementNames: Record<number, string> = {
  1: 'Explorer',
  2: 'Navigator',
  3: 'Trailblazer',
};

const involvementIcons: Record<number, IconComponent> = {
  1: CompassIcon,
  2: BullseyeIcon,
  3: MountainIcon,
};

/**
 * Creates the app's state: the stores kept on the device and the values
 * derived from them. The app layout creates one and shares it through
 * `AppStateScope`; see `#/data/app-state`.
 *
 * Stored values must be treated as immutable: always `set` a new value
 * instead of mutating the current one, or the change is neither shown nor
 * saved.
 */
export function createAppState() {
  const controller = new AbortController();
  const { signal } = controller;

  const notificationsEnabled = persisted(
    LOCALSTORAGE_KEYS.notificationsEnabled,
    false,
    signal
  );
  const selectedCategories = persisted<string[]>(
    LOCALSTORAGE_KEYS.selectedCategories,
    [],
    signal,
    stored.stringList
  );
  const involvementLevel = persisted(
    LOCALSTORAGE_KEYS.involvementLevel,
    0,
    signal,
    stored.involvement
  );
  const appLoadingState = persisted<AppSetupState>(
    LOCALSTORAGE_KEYS.appLoadingState,
    'setup',
    signal,
    stored.setupState
  );
  const dailyGoals = persisted<GoalStateSerialized[]>(
    LOCALSTORAGE_KEYS.goalsForTheDay,
    [],
    signal,
    stored.goalStateList
  );
  const dailyGoalsDateStamp = persisted<string | null>(
    LOCALSTORAGE_KEYS.goalsForTheDayDateStamp,
    null,
    signal,
    stored.dayStamp
  );
  const pendingHistory = persisted<PendingDay[]>(
    LOCALSTORAGE_KEYS.pendingHistory,
    [],
    signal,
    stored.pendingDays
  );
  const lastLoadedChunk = persisted(
    LOCALSTORAGE_KEYS.lastLoadedChunk,
    0,
    signal,
    stored.chunkNumber
  );
  const themeColor = persisted<ThemeColor>(
    LOCALSTORAGE_KEYS.themeColor,
    DEFAULT_THEME,
    signal,
    stored.themeColor
  );
  const selectedFont = persisted<FontFamily>(
    LOCALSTORAGE_KEYS.selectedFont,
    DEFAULT_FONT,
    signal,
    stored.fontFamily
  );
  const morningTime = persisted<MorningTime>(
    LOCALSTORAGE_KEYS.morningTime,
    getRandomMorningTime(),
    signal,
    stored.morningTime
  );
  const username = persisted(LOCALSTORAGE_KEYS.username, '', signal);

  /** The current time, refreshed by {@link connectAppState}. */
  const liveDate = Cell.source(new Date());
  const systemPrefersDark = Cell.source(false);

  const involvementLevelStr = Cell.derived(() => {
    return involvementNames[involvementLevel.get()] ?? '';
  });
  const involvementLevelIcon = Cell.derived<IconComponent | null>(() => {
    return involvementIcons[involvementLevel.get()] ?? null;
  });
  const completedGoals = Cell.derived(() => {
    return dailyGoals.get().filter((s) => s.state === 'completed').length;
  });
  const numberOfScheduledGoals = Cell.derived(() => {
    return dailyGoals.get().filter((s) => s.state === 'scheduled').length;
  });
  const forfeitedGoals = Cell.derived(() => {
    return dailyGoals.get().filter((s) => s.state === 'forfeited').length;
  });
  const goalsCompleted = Cell.derived(() => {
    const goals = dailyGoals.get();
    return goals.length > 0 && goals.every((s) => s.state === 'completed');
  });
  const hasDailyGoals = Cell.derived(() => dailyGoals.get().length > 0);
  const todayStr = Cell.derived(() => toDayString(liveDate.get()));
  const timeOfDay = Cell.derived<TimeOfDay>(() => {
    const hours = liveDate.get().getHours();
    if (hours < 12) return 'morning';
    if (hours < 18) return 'afternoon';
    return 'evening';
  });
  const isDark = Cell.derived(() => {
    const theme = themeColor.get();
    return theme === 'Dark' || (theme === 'System' && systemPrefersDark.get());
  });

  return {
    notificationsEnabled,
    selectedCategories,
    involvementLevel,
    appLoadingState,
    dailyGoals,
    dailyGoalsDateStamp,
    pendingHistory,
    lastLoadedChunk,
    themeColor,
    selectedFont,
    morningTime,
    username,
    liveDate,
    systemPrefersDark,
    involvementLevelStr,
    involvementLevelIcon,
    completedGoals,
    numberOfScheduledGoals,
    forfeitedGoals,
    goalsCompleted,
    hasDailyGoals,
    todayStr,
    timeOfDay,
    isDark,
    /** Stops following changes made in other tabs. */
    dispose: () => controller.abort(),
  };
}

export type AppState = ReturnType<typeof createAppState>;

/**
 * Connects the state to the page: theme and font attributes, the system
 * colour scheme, the clock, and the notification permission.
 *
 * @returns A function that disconnects everything again.
 */
export function connectAppState(state: AppState) {
  const root = document.documentElement;
  const cleanups: Array<() => void> = [];
  const on = (target: EventTarget, type: string, listener: EventListener) => {
    target.addEventListener(type, listener);
    cleanups.push(() => target.removeEventListener(type, listener));
  };

  migrateLegacyDayCache(state);

  if (window.Notification?.permission !== 'granted') {
    state.notificationsEnabled.set(false);
  }

  const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
  state.systemPrefersDark.set(colorScheme.matches);
  on(colorScheme, 'change', () => {
    state.systemPrefersDark.set(colorScheme.matches);
  });

  cleanups.push(
    state.themeColor.runAndListen((theme) => {
      root.dataset.theme = theme;
    }),
    state.selectedFont.runAndListen((font) => {
      root.dataset.font = font;
    }),
    state.isDark.runAndListen((dark) => {
      root.toggleAttribute('data-is-dark', dark);
    })
  );

  const keyframes = [{ scale: 1 }, { scale: 0.97 }, { scale: 1 }];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  cleanups.push(
    state.isDark.listen((dark) => {
      setMetaTheme(dark ? '#111111' : '#ffffff');
      if (!reducedMotion.matches) {
        document.body.animate(keyframes, { duration: 250 });
      }
    })
  );

  const tick = () => state.liveDate.set(new Date());
  const interval = window.setInterval(tick, DATE_UPDATE_INTERVAL);
  cleanups.push(() => window.clearInterval(interval));
  on(document, 'visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
  });
  on(window, 'pageshow', tick);

  return () => {
    for (const cleanup of cleanups.splice(0)) cleanup();
  };
}

/**
 * Older versions kept a finished day in `goals-for-the-day-cache` until it
 * was saved. Those days move to the pending history so they are not lost.
 */
function migrateLegacyDayCache(state: AppState) {
  const key = LOCALSTORAGE_KEYS.goalsForTheDayCache;
  let legacy: GoalStateSerialized[] = [];
  try {
    legacy = JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    legacy = [];
  }
  localStorage.removeItem(key);
  const date = state.dailyGoalsDateStamp.get();
  if (!Array.isArray(legacy) || legacy.length === 0 || !date) return;
  const pending = state.pendingHistory.get();
  if (pending.some((day) => day.date === date)) return;
  state.pendingHistory.set([...pending, { date, goalStates: legacy }]);
  if (state.dailyGoals.get().length === 0) state.dailyGoalsDateStamp.set(null);
}
