import { categories } from '#/data/categories';
import { LATEST_DATA_CHUNK } from '#/data/constants';
import type { GoalPropsSerialized, GoalStateSerialized } from '#/data/entities';
import { connectWorker } from '#/library/bridge';
import { Temporal } from 'temporal-polyfill';
import type { Db } from './types';
import type { GoalUpdateResult } from './update';
import DbWorker from './db.worker?worker';

let send: Db.Fn | null = null;

/** One dedicated worker per tab, started on first use. */
function toDbWorker<T extends Db.Requests.Request>(message: T) {
  send ??= connectWorker<Db.Fn>(new DbWorker({ name: 'enjoy-your-day:db' }));
  return send(message);
}

let catalogueReady: Promise<GoalUpdateResult> | null = null;

/**
 * Loads every goal chunk that is not stored yet. Calling it again while it
 * runs returns the same promise, so the catalogue is never loaded twice at
 * once from one tab. A failed load can be retried by calling it again.
 *
 * @param lastLoadedChunk The last chunk known to be stored.
 * @param onProgress Receives the last fully stored chunk, even on failure,
 * so the next launch resumes from there.
 */
export function initializeDatabase(
  lastLoadedChunk: number,
  onProgress: (loadedChunk: number) => void
) {
  catalogueReady ??= toDbWorker({
    type: 'goals.update',
    categoryList: categories.map(({ uuid, name, theme }) => ({
      uuid,
      name,
      theme,
    })),
    lastLoadedChunk,
    latestChunk: LATEST_DATA_CHUNK,
  }).then(
    (result) => {
      onProgress(result.loadedChunk);
      if (result.error) {
        catalogueReady = null;
        console.error('Goal catalogue is incomplete:', result.error);
      }
      return result;
    },
    (error) => {
      catalogueReady = null;
      throw error;
    }
  );
  return catalogueReady;
}

/**
 * Waits for the catalogue load started by {@link initializeDatabase}.
 * Queries that read goals call this first so they never see a half-filled
 * database on the first launch.
 */
async function catalogue() {
  try {
    await catalogueReady;
  } catch {
    // A failed load still leaves earlier chunks usable.
  }
}

export async function createUser(name: string) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const startDate = Temporal.Now.zonedDateTimeISO(timezone).toString();
  return toDbWorker({
    type: 'metadata.record',
    metadata: { uuid: crypto.randomUUID(), name, startDate, deviceToken: null },
  });
}

export function getUserUuid() {
  return toDbWorker({ type: 'metadata.uuid' });
}

export function storeDeviceToken(deviceToken: string) {
  return toDbWorker({ type: 'metadata.store.deviceToken', deviceToken });
}

export function updateUsername(username: string) {
  return toDbWorker({ type: 'metadata.update.username', username });
}

export interface AutoRecommendationRequest {
  categories: string[];
  preferredInvolvementLevel: number;
}

export async function getAutoRecommendations(
  details: AutoRecommendationRequest
): Promise<GoalPropsSerialized[]> {
  await catalogue();
  return toDbWorker({ type: 'goals.today', ...details });
}

export async function getExampleGoalInstruction(
  selected: string[],
  categories: string[]
) {
  await catalogue();
  return toDbWorker({ type: 'goals.search-example', selected, categories });
}

export async function getAutoCompleteSuggestions(
  query: string,
  addedUuids: string[],
  maxResults = 5
): Promise<GoalPropsSerialized[]> {
  if (!query.trim()) return [];
  await catalogue();
  return toDbWorker({
    type: 'goals.autocomplete',
    query,
    addedUuids,
    maxResults,
  });
}

export async function saveGoalState(
  goalStates: GoalStateSerialized[],
  date: string
) {
  const saved = await toDbWorker({ type: 'goals.record', goalStates, date });
  if (!saved) throw new Error(`Could not save the goals for ${date}.`);
  return saved;
}

export async function getGoalByUuid(uuid: string) {
  await catalogue();
  return toDbWorker({ type: 'goals.get', uuid });
}

export function getInsightsOverview(todaysData: GoalStateSerialized[]) {
  return toDbWorker({ type: 'insights.overview', todaysData });
}

export function resetDbData() {
  catalogueReady = null;
  return toDbWorker({ type: 'metadata.reset' });
}

export interface InsightHistoryRequest {
  start: string;
  end: string;
}

export function getInsightsHistory(details: InsightHistoryRequest) {
  return toDbWorker({ type: 'insights.history', ...details });
}
