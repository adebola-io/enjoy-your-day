import type { GoalProps } from '#/data/entities';
import type { SendableCategory } from '../../data/categories';
import { dexie } from './dexie';

interface RawGoal extends Omit<GoalProps, 'categories' | 'dateAdded'> {
  dateAdded: string;
  categories: string[];
}

type RawGoalPatch = Partial<RawGoal> & Pick<RawGoal, 'uuid'>;

interface RawChunkGoals {
  added?: RawGoal[];
  removed?: string[];
  updated?: RawGoalPatch[];
}

interface RawChunk {
  chunk: number;
  goals: RawChunkGoals;
}

export interface GoalUpdateResult {
  /** The last chunk that is now fully stored. */
  loadedChunk: number;
  /** Set when a chunk could not be loaded; later chunks were not applied. */
  error?: string;
}

function toGoal(raw: RawGoal, knownCategories: Set<string>): GoalProps {
  for (const name of raw.categories) {
    if (!knownCategories.has(name)) {
      console.error('Category not found locally:', name);
    }
  }
  return {
    ...raw,
    dateAdded: new Date(raw.dateAdded),
    categories: new Set(raw.categories),
  };
}

async function fetchChunk(index: number): Promise<RawChunk> {
  const response = await fetch(`/json/${index}.json`);
  if (!response.ok) {
    throw new Error(`Chunk ${index} failed to load (${response.status}).`);
  }
  return response.json();
}

async function applyChunk(chunk: RawChunk, knownCategories: Set<string>) {
  const { added = [], removed = [], updated = [] } = chunk.goals;
  await dexie.transaction('rw', dexie.goals, async () => {
    // `bulkPut` (not `bulkAdd`) so re-applying a chunk after an interrupted
    // update does not fail on goals that were already stored.
    await dexie.goals.bulkPut(added.map((g) => toGoal(g, knownCategories)));
    if (removed.length) await dexie.goals.bulkDelete(removed);
    for (const { uuid, ...changes } of updated) {
      const patch: Partial<GoalProps> = { ...changes } as Partial<GoalProps>;
      if (changes.categories) patch.categories = new Set(changes.categories);
      if (changes.dateAdded) patch.dateAdded = new Date(changes.dateAdded);
      await dexie.goals.update(uuid, patch);
    }
  });
}

async function runUpdate(
  lastLoadedChunk: number,
  latestChunk: number,
  categoryList: SendableCategory[]
): Promise<GoalUpdateResult> {
  const knownCategories = new Set(categoryList.map((c) => c.name));
  const indexes: number[] = [];
  for (let i = lastLoadedChunk + 1; i <= latestChunk; i++) indexes.push(i);

  // Downloads run in parallel, but chunks are applied strictly in order:
  // a later chunk may remove or change goals that an earlier one added.
  const downloads = indexes.map((index) => fetchChunk(index));
  for (const download of downloads) download.catch(() => {});

  let loadedChunk = lastLoadedChunk;
  for (let i = 0; i < indexes.length; i++) {
    try {
      await applyChunk(await downloads[i], knownCategories);
      loadedChunk = indexes[i];
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Stopped loading goals at chunk ${indexes[i]}.`, error);
      return { loadedChunk, error: message };
    }
  }
  return { loadedChunk };
}

/**
 * Brings the goal catalogue up to `latestChunk`. Tabs share one database, so
 * the work runs under a cross-tab lock; a tab that waited for another one
 * re-reads nothing and simply applies whatever is still missing (chunks are
 * idempotent).
 */
export function updateGoalCatalogue(
  lastLoadedChunk: number,
  latestChunk: number,
  categoryList: SendableCategory[]
): Promise<GoalUpdateResult> {
  if (lastLoadedChunk >= latestChunk) {
    return Promise.resolve({ loadedChunk: lastLoadedChunk });
  }
  const locks = (globalThis.navigator as Navigator | undefined)?.locks;
  const run = () => runUpdate(lastLoadedChunk, latestChunk, categoryList);
  if (!locks) return run();
  // The DOM typings wrap an async callback's result in a second promise;
  // at runtime the lock resolves with the callback's value.
  return locks.request(
    'enjoy-your-day:goal-catalogue',
    run
  ) as unknown as Promise<GoalUpdateResult>;
}
