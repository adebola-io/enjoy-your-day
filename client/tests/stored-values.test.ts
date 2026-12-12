import { describe, expect, it } from 'vitest';
import { isPastDay } from '#/data/daily';
import {
  dayStamp,
  goalStateList,
  involvement,
  morningTime,
  pendingDays,
  stringList,
  themeColor,
} from '#/data/stored-values';

const goal = (uuid: string) => ({
  goal: { uuid, title: 'T', instruction: 'Do it.', categories: ['Arts'] },
  state: 'scheduled',
  updatedAt: null,
});

describe('stored values', () => {
  it('keeps well-formed goals once each and drops the rest', () => {
    const list = goalStateList([goal('a'), {}, null, goal('a'), goal('b')]);
    expect(list?.map((g) => g.goal.uuid)).toEqual(['a', 'b']);
    expect(goalStateList('text')).toBeUndefined();
    expect(goalStateList(null)).toBeUndefined();
    expect(goalStateList([{ ...goal('c'), state: 'done' }])).toEqual([]);
  });

  it('accepts only real day stamps', () => {
    expect(dayStamp('2026-12-12')).toBe('2026-12-12');
    expect(dayStamp(null)).toBeNull();
    expect(dayStamp('not a date')).toBeUndefined();
    expect(dayStamp(5)).toBeUndefined();
  });

  it('keeps pending days that can still be saved', () => {
    const days = pendingDays([
      { date: '2026-12-11', goalStates: [goal('a')] },
      { date: '2026-12-10' },
      { date: 'yesterday', goalStates: [goal('b')] },
      {},
    ]);
    expect(days).toEqual([{ date: '2026-12-11', goalStates: [goal('a')] }]);
  });

  it('checks the simple settings', () => {
    expect(stringList(['Arts', 1, 'Music'])).toEqual(['Arts', 'Music']);
    expect(stringList('Arts')).toBeUndefined();
    expect(involvement(2)).toBe(2);
    expect(involvement(99)).toBeUndefined();
    expect(involvement('high')).toBeUndefined();
    expect(themeColor('Dark')).toBe('Dark');
    expect(themeColor('Purple')).toBeUndefined();
    expect(morningTime({ hours: 7, minutes: 30 })).toEqual({
      hours: 7,
      minutes: 30,
    });
    expect(morningTime({ hours: 25, minutes: 0 })).toBeUndefined();
    expect(morningTime(5)).toBeUndefined();
  });
});

describe('isPastDay', () => {
  it('is true only for days before today, or unreadable stamps', () => {
    expect(isPastDay('2026-12-11', '2026-12-12')).toBe(true);
    expect(isPastDay('2026-12-12', '2026-12-12')).toBe(false);
    // The clock moved back: the plan is kept.
    expect(isPastDay('2026-12-13', '2026-12-12')).toBe(false);
    expect(isPastDay('garbage', '2026-12-12')).toBe(true);
  });
});
