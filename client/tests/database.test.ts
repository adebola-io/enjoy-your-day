import 'fake-indexeddb/auto';
import type { GoalProps, GoalStateSerialized } from '#/data/entities';
import { dexie } from '#/services/database/dexie';
import { autoCompleteGoals, recordGoalState } from '#/services/database/goals';
import { insightsOverview } from '#/services/database/insights';
import { updateGoalCatalogue } from '#/services/database/update';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const today = Temporal.Now.plainDateISO();
const day = (offset: number) => today.add({ days: offset }).toString();

function goalState(
  uuid: string,
  state: GoalStateSerialized['state'],
  updatedAt: string | null = null
): GoalStateSerialized {
  return {
    state,
    updatedAt,
    goal: {
      uuid,
      title: uuid,
      instruction: `Do ${uuid}.`,
      info: '',
      icon: 'cookie',
      color: '#003f5c',
      involvement: 1,
      dateAdded: new Date(0).toISOString(),
      categories: ['Wellness'],
    },
  };
}

const record = (goalStates: GoalStateSerialized[], date: string) =>
  recordGoalState({
    id: 'test',
    message: { type: 'goals.record', goalStates, date },
  });

const overview = () =>
  insightsOverview({
    id: 'test',
    message: { type: 'insights.overview', todaysData: [] },
  });

const card = async (name: string) => {
  const { cards } = await overview();
  return cards.find((c) => c.name === name);
};

beforeEach(async () => {
  await dexie.userMetadata.add({
    uuid: 'user',
    name: 'Ada',
    startDate: Temporal.Now.zonedDateTimeISO()
      .subtract({ days: 30 })
      .toString(),
    deviceToken: null,
  });
});

afterEach(async () => {
  await Promise.all([
    dexie.goals.clear(),
    dexie.history.clear(),
    dexie.userMetadata.clear(),
  ]);
  vi.unstubAllGlobals();
});

describe('recording a day', () => {
  it('keeps one record per day when the same day is saved twice', async () => {
    await record([goalState('a', 'completed')], day(-1));
    await record(
      [goalState('a', 'completed'), goalState('b', 'scheduled')],
      day(-1)
    );
    const records = await dexie.history.where('date').equals(day(-1)).toArray();
    expect(records).toHaveLength(1);
    expect(records[0].goalStates).toHaveLength(2);
  });

  it('is safe to save the same day concurrently', async () => {
    await Promise.all([
      record([goalState('a', 'completed')], day(-2)),
      record([goalState('a', 'completed')], day(-2)),
    ]);
    expect(await dexie.history.count()).toBe(1);
  });
});

describe('insights', () => {
  it('reports the longest streak of fully completed consecutive days', async () => {
    await record([goalState('a', 'completed')], day(-6));
    await record([goalState('a', 'completed')], day(-5));
    await record([goalState('a', 'completed')], day(-4));
    await record([goalState('a', 'scheduled')], day(-3)); // breaks it
    await record([goalState('a', 'completed')], day(-2));
    await record([goalState('a', 'completed')], day(-1));
    const streak = await card('Longest Streak');
    expect(streak?.value).toBe('3');
    expect(streak?.description).toContain('3 days');
  });

  it('does not count a gap between days as a streak', async () => {
    await record([goalState('a', 'completed')], day(-5));
    await record([goalState('a', 'completed')], day(-3));
    expect((await card('Longest Streak'))?.value).toBe('1');
  });

  it('averages the daily completion rate', async () => {
    await record(
      [goalState('a', 'completed'), goalState('b', 'scheduled')],
      day(-2)
    );
    await record([goalState('a', 'completed')], day(-1));
    // (50% + 100%) / 2
    expect((await card('Average Completion Rate'))?.value).toBe('75.0');
  });

  it('counts mornings before noon', async () => {
    // Five days in: past "New Kid", not yet an "Observer".
    await dexie.userMetadata.update('user', {
      startDate: Temporal.Now.zonedDateTimeISO()
        .subtract({ days: 5 })
        .toString(),
    });
    const morning = `${day(-1)}T08:30:00`;
    await record(
      [
        goalState('a', 'completed', morning),
        goalState('b', 'completed', morning),
      ],
      day(-1)
    );
    const { userBadge } = await overview();
    expect(userBadge.name).toBe('Early Bird.');
  });

  it('works without a user record', async () => {
    await dexie.userMetadata.clear();
    await expect(overview()).resolves.toHaveProperty('cards');
  });
});

describe('goal catalogue updates', () => {
  const chunk = (n: number, goals: object) => ({ chunk: n, goals });
  const rawGoal = (uuid: string) => ({
    uuid,
    title: uuid,
    instruction: uuid,
    info: '',
    icon: 'cookie',
    color: '#003f5c',
    involvement: 1,
    dateAdded: '2025-01-01T00:00:00.000Z',
    categories: ['Wellness'],
  });

  it('applies chunks in order even when later ones download first', async () => {
    const chunks: Record<number, object> = {
      1: chunk(1, { added: [rawGoal('a'), rawGoal('b')] }),
      2: chunk(2, { removed: ['a'], updated: [{ uuid: 'b', title: 'B2' }] }),
    };
    vi.stubGlobal('fetch', async (url: string) => {
      const n = Number(url.match(/(\d+)\.json/)?.[1]);
      // Chunk 1 arrives after chunk 2.
      await new Promise((r) => setTimeout(r, n === 1 ? 30 : 0));
      return new Response(JSON.stringify(chunks[n]));
    });
    const result = await updateGoalCatalogue(0, 2, [
      { uuid: 'w', name: 'Wellness', theme: '#fff' },
    ]);
    expect(result).toEqual({ loadedChunk: 2 });
    expect(await dexie.goals.get('a')).toBeUndefined();
    expect((await dexie.goals.get('b'))?.title).toBe('B2');
  });

  it('stops at the last good chunk when one fails', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      const n = Number(url.match(/(\d+)\.json/)?.[1]);
      if (n === 2) return new Response('', { status: 503 });
      return new Response(
        JSON.stringify(chunk(n, { added: [rawGoal(`g${n}`)] }))
      );
    });
    const result = await updateGoalCatalogue(0, 3, []);
    expect(result.loadedChunk).toBe(1);
    expect(result.error).toMatch(/Chunk 2/);
    expect(await dexie.goals.get('g3')).toBeUndefined();
  });

  it('can re-apply a chunk that was already stored', async () => {
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(JSON.stringify(chunk(1, { added: [rawGoal('a')] })))
    );
    await updateGoalCatalogue(0, 1, []);
    await expect(updateGoalCatalogue(0, 1, [])).resolves.toEqual({
      loadedChunk: 1,
    });
    expect(await dexie.goals.count()).toBe(1);
  });
});

describe('goal search', () => {
  const storedGoal = (
    uuid: string,
    title: string,
    instruction: string
  ): GoalProps => ({
    uuid,
    title,
    instruction,
    info: '',
    icon: 'cookie',
    color: '#003f5c',
    involvement: 1,
    dateAdded: new Date(0),
    categories: new Set(['Wellness']),
  });

  const search = async (query: string) => {
    const results = await autoCompleteGoals({
      id: 'test',
      message: {
        type: 'goals.autocomplete',
        query,
        addedUuids: [],
        maxResults: 5,
      },
    });
    return results.map((goal) => goal.instruction);
  };

  it('puts goals that start with the query before ones that only contain it', async () => {
    await dexie.goals.bulkAdd([
      // Earlier in the catalogue, and only a match inside a word.
      storedGoal('a', 'Thread Lightly', 'Win an argument on the internet.'),
      storedGoal('b', 'Spread Joy', 'Compliment a stranger.'),
      storedGoal('c', 'Page Turner', "Read a bestseller's first chapter."),
      storedGoal('d', 'Wise Words', 'Find and read a positive quote.'),
    ]);
    expect(await search('read')).toEqual([
      "Read a bestseller's first chapter.",
      'Find and read a positive quote.',
      'Win an argument on the internet.',
      'Compliment a stranger.',
    ]);
  });

  it('finds goals by category name, whatever its case', async () => {
    await dexie.goals.bulkAdd([storedGoal('a', 'Calm', 'Breathe slowly.')]);
    expect(await search('wellness')).toEqual(['Breathe slowly.']);
  });
});
