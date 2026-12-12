import type { Sanitizer } from '#/library/storage';
import type { GoalStateSerialized } from './entities';
import type {
  AppSetupState,
  FontFamily,
  MorningTime,
  PendingDay,
  ThemeColor,
} from './state';

// Checks for the values kept in localStorage. A value that does not fit
// (from an older version, edited by hand, cut off mid-write) falls back to
// the default instead of breaking the app; lists keep their usable items.

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const GOAL_STATES = new Set(['scheduled', 'completed', 'forfeited']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(...options: T[]): Sanitizer<T> {
  return (value) => (options.includes(value as T) ? (value as T) : undefined);
}

function isGoalState(value: unknown): value is GoalStateSerialized {
  if (!isRecord(value) || !isRecord(value.goal)) return false;
  const { goal } = value;
  return (
    typeof goal.uuid === 'string' &&
    typeof goal.instruction === 'string' &&
    typeof goal.title === 'string' &&
    Array.isArray(goal.categories) &&
    GOAL_STATES.has(value.state as string) &&
    (value.updatedAt === null || typeof value.updatedAt === 'string')
  );
}

/** Today's checklist: the well-formed entries, once each. */
export const goalStateList: Sanitizer<GoalStateSerialized[]> = (value) => {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  return value.filter((item): item is GoalStateSerialized => {
    if (!isGoalState(item) || seen.has(item.goal.uuid)) return false;
    seen.add(item.goal.uuid);
    return true;
  });
};

/** A day as YYYY-MM-DD, or null. */
export const dayStamp: Sanitizer<string | null> = (value) => {
  if (value === null) return null;
  return typeof value === 'string' && DAY_PATTERN.test(value)
    ? value
    : undefined;
};

/** Finished days waiting to be written to the database. */
export const pendingDays: Sanitizer<PendingDay[]> = (value) => {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((day): PendingDay[] => {
    if (!isRecord(day) || typeof day.date !== 'string') return [];
    if (!DAY_PATTERN.test(day.date)) return [];
    const goalStates = goalStateList(day.goalStates);
    return goalStates?.length ? [{ date: day.date, goalStates }] : [];
  });
};

export const stringList: Sanitizer<string[]> = (value) => {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === 'string');
};

function integerBetween(min: number, max: number): Sanitizer<number> {
  return (value) =>
    Number.isInteger(value) &&
    (value as number) >= min &&
    (value as number) <= max
      ? (value as number)
      : undefined;
}

/** 0 (not chosen yet) or one of the three levels. */
export const involvement = integerBetween(0, 3);

export const chunkNumber = integerBetween(0, Number.MAX_SAFE_INTEGER);

export const setupState = oneOf<AppSetupState>('setup', 'done');

export const themeColor = oneOf<ThemeColor>('Light', 'Dark', 'System');

export const fontFamily = oneOf<FontFamily>(
  'System',
  'Inter',
  'Cursive',
  'SchibstedGrotesk'
);

export const morningTime: Sanitizer<MorningTime> = (value) => {
  if (!isRecord(value)) return undefined;
  const hours = integerBetween(0, 23)(value.hours);
  const minutes = integerBetween(0, 59)(value.minutes);
  return hours === undefined || minutes === undefined
    ? undefined
    : { hours, minutes };
};
