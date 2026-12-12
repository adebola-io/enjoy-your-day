import type { GoalPropsSerialized, GoalStateSerialized } from '#/data/entities';
import { readStored } from '#/library/storage';
import { getRandomMorningTime } from '#/library/utils';
import {
  createUser,
  type AutoRecommendationRequest,
  getAutoRecommendations,
  initializeDatabase,
  resetDbData,
  saveGoalState,
  updateUsername,
} from '#/services/database';
import { Cell } from 'retend';
import { Temporal } from 'temporal-polyfill';
import {
  type AppState,
  DEFAULT_FONT,
  DEFAULT_THEME,
  getToday,
  LOCALSTORAGE_KEYS,
  type PendingDay,
} from './state';
import * as stored from './stored-values';

/**
 * Runs `task` while holding a lock shared by every tab of the app, so two
 * tabs never perform the same state transition at the same time.
 */
function withLock<T>(name: string, task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) return task();
  // The DOM typings wrap an async callback's result in a second promise.
  return locks.request(`enjoy-your-day:${name}`, task) as unknown as Promise<T>;
}

/**
 * Whether a plan stamped with `stamp` belongs to a day that has ended. A
 * stamp later than today (the clock was moved back, or the user flew west
 * past midnight) is not stale: that plan is kept rather than filed away. An
 * unreadable stamp counts as stale.
 */
export function isPastDay(stamp: string, today: string) {
  return !/^\d{4}-\d{2}-\d{2}$/.test(stamp) || stamp < today;
}

/** Converts a goal from the database into today's checklist entry. */
export function toScheduledGoal(
  goal: GoalPropsSerialized
): GoalStateSerialized {
  return {
    goal: {
      ...goal,
      categories: Array.from(goal.categories),
      dateAdded: new Date(goal.dateAdded).toISOString(),
    },
    state: 'scheduled',
    updatedAt: null,
  };
}

// ---------------------------------------------------------------------------
// Catalogue.
// ---------------------------------------------------------------------------

/** Starts (or joins) loading the goal catalogue into the database. */
export function loadGoalCatalogue(state: AppState) {
  return initializeDatabase(state.lastLoadedChunk.get(), (chunk) => {
    state.lastLoadedChunk.set(chunk);
  });
}

/**
 * Recommends goals for today. Waits for the catalogue download first, and
 * starts it again if it failed (offline on the first launch, say). Fails
 * when no goals could be downloaded at all, so the planner can say so
 * instead of showing an empty list.
 */
export async function recommendGoals(
  state: AppState,
  request: AutoRecommendationRequest
) {
  const catalogue = await loadGoalCatalogue(state);
  if (catalogue.error && catalogue.loadedChunk === 0) {
    throw new Error(
      'The goals could not be downloaded. Check your connection and try again.'
    );
  }
  return getAutoRecommendations(request);
}

// ---------------------------------------------------------------------------
// The day's goals.
// ---------------------------------------------------------------------------

export class GoalsAlreadySetError extends Error {
  constructor() {
    super('Your goals for today have already been set.');
  }
}

/**
 * Commits the goals for today. Fails if today already has goals (they may
 * have been set from another tab while this one was open), instead of
 * silently replacing them.
 */
export async function saveGoalsForToday(
  state: AppState,
  goals: GoalPropsSerialized[]
) {
  if (goals.length === 0) throw new Error('Add at least one goal first.');
  await rollOverIfNeeded(state);
  const today = getToday();
  return withLock('daily-goals', async () => {
    const stamp = readStored<string | null>(
      LOCALSTORAGE_KEYS.goalsForTheDayDateStamp,
      null,
      stored.dayStamp
    );
    const current = readStored<GoalStateSerialized[]>(
      LOCALSTORAGE_KEYS.goalsForTheDay,
      [],
      stored.goalStateList
    );
    if (stamp && !isPastDay(stamp, today) && current.length > 0) {
      // Pick up the other tab's goals in case the storage event is late.
      state.dailyGoals.set(current);
      throw new GoalsAlreadySetError();
    }
    const unique = new Map(goals.map((goal) => [goal.uuid, goal]));
    state.dailyGoals.set([...unique.values()].map(toScheduledGoal));
    state.dailyGoalsDateStamp.set(today);
    return true;
  });
}

/**
 * Marks one of today's goals as completed or scheduled. Forfeited goals are
 * final and are left as they are.
 */
export function setGoalCompleted(
  state: AppState,
  uuid: string,
  completed: boolean
) {
  updateGoal(state, uuid, (goalState) => {
    if (goalState.state === 'forfeited') return goalState;
    return {
      ...goalState,
      state: completed ? 'completed' : 'scheduled',
      updatedAt: completed ? Temporal.Now.plainDateTimeISO().toString() : null,
    };
  });
}

/** Forfeits one of today's goals. */
export function forfeitGoal(state: AppState, uuid: string) {
  updateGoal(state, uuid, (goalState) => {
    if (goalState.state !== 'scheduled') return goalState;
    return {
      ...goalState,
      state: 'forfeited',
      updatedAt: Temporal.Now.plainDateTimeISO().toString(),
    };
  });
}

function updateGoal(
  state: AppState,
  uuid: string,
  update: (goalState: GoalStateSerialized) => GoalStateSerialized
) {
  const goals = state.dailyGoals.get();
  const index = goals.findIndex((g) => g.goal.uuid === uuid);
  if (index === -1) return;
  const next = update(goals[index]);
  if (next === goals[index]) return;
  state.dailyGoals.set(goals.map((goal, i) => (i === index ? next : goal)));
}

/** Adds an extra goal to today's list. Adding the same goal twice is a no-op. */
export function addGoalToToday(state: AppState, goal: GoalPropsSerialized) {
  const goals = state.dailyGoals.get();
  if (goals.some((g) => g.goal.uuid === goal.uuid)) return false;
  state.dailyGoals.set([...goals, toScheduledGoal(goal)]);
  if (!state.dailyGoalsDateStamp.get()) {
    state.dailyGoalsDateStamp.set(getToday());
  }
  return true;
}

// ---------------------------------------------------------------------------
// Day rollover.
// ---------------------------------------------------------------------------

let rollover: Promise<void> | null = null;

/**
 * When the stored goals belong to an earlier day, moves them to the pending
 * history, clears today's list, and saves every pending day.
 *
 * The day is only removed from the pending history after the database has
 * stored it, so a failed save (a closed tab, a full disk) is retried on the
 * next launch instead of being lost.
 */
export function rollOverIfNeeded(state: AppState): Promise<void> {
  rollover ??= withLock('rollover', async () => {
    const today = getToday();
    // Read straight from storage: another tab may have rolled over already
    // and this tab's cells only catch up when the storage event arrives.
    const stamp = readStored<string | null>(
      LOCALSTORAGE_KEYS.goalsForTheDayDateStamp,
      null,
      stored.dayStamp
    );
    const goals = readStored<GoalStateSerialized[]>(
      LOCALSTORAGE_KEYS.goalsForTheDay,
      [],
      stored.goalStateList
    );
    let pending = readStored<PendingDay[]>(
      LOCALSTORAGE_KEYS.pendingHistory,
      [],
      stored.pendingDays
    );

    if (stamp && isPastDay(stamp, today)) {
      if (goals.length > 0) {
        pending = [
          ...pending.filter((day) => day.date !== stamp),
          { date: stamp, goalStates: goals },
        ];
        state.pendingHistory.set(pending);
      }
      state.dailyGoals.set([]);
      state.dailyGoalsDateStamp.set(null);
    }

    for (const day of pending) {
      try {
        await saveGoalState(day.goalStates, day.date);
        state.pendingHistory.set(
          readStored<PendingDay[]>(
            LOCALSTORAGE_KEYS.pendingHistory,
            [],
            stored.pendingDays
          ).filter((entry) => entry.date !== day.date)
        );
      } catch (error) {
        console.error(`Could not save the goals for ${day.date}.`, error);
      }
    }
  }).finally(() => {
    rollover = null;
  });
  return rollover;
}

/**
 * Rolls the day over now, and again whenever the date changes.
 * @returns A function that stops watching.
 */
export function watchDayRollover(state: AppState) {
  void rollOverIfNeeded(state);
  return state.todayStr.listen(() => void rollOverIfNeeded(state));
}

// ---------------------------------------------------------------------------
// User.
// ---------------------------------------------------------------------------

let onboardingCompletion: Promise<void> | null = null;

/**
 * Records the user and finishes onboarding. Safe to call more than once:
 * concurrent calls share the same work.
 */
export function completeOnboarding(state: AppState) {
  onboardingCompletion ??= (async () => {
    await createUser(state.username.get().trim());
    state.appLoadingState.set('done');
  })().finally(() => {
    onboardingCompletion = null;
  });
  return onboardingCompletion;
}

/**
 * Keeps the stored user record's name in step with the username, after
 * typing pauses and only for non-empty names.
 * @returns A function that stops syncing.
 */
export function syncUsernameToDatabase(state: AppState) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const stopListening = state.username.listen((name) => {
    clearTimeout(timeout);
    const trimmed = name.trim();
    if (!trimmed || state.appLoadingState.get() !== 'done') return;
    timeout = setTimeout(() => {
      updateUsername(trimmed).catch((error) => console.error(error));
    }, 500);
  });
  return () => {
    clearTimeout(timeout);
    stopListening();
  };
}

/** Deletes everything the app has stored on this device. */
export async function resetAllData(state: AppState) {
  await resetDbData();
  Cell.batch(() => {
    state.appLoadingState.set('setup');
    state.dailyGoals.set([]);
    state.dailyGoalsDateStamp.set(null);
    state.pendingHistory.set([]);
    state.username.set('');
    state.selectedCategories.set([]);
    state.involvementLevel.set(0);
    state.notificationsEnabled.set(false);
    state.morningTime.set(getRandomMorningTime());
    state.themeColor.set(DEFAULT_THEME);
    state.selectedFont.set(DEFAULT_FONT);
    state.lastLoadedChunk.set(0);
  });
}
