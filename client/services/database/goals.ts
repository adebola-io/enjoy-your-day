import { dexie } from './dexie';
import type { Db } from './types';
import { updateGoalCatalogue } from './update';
import { shuffleArray } from './utils';
import type { GoalProps, GoalPropsSerialized } from '#/data/entities';
import { Temporal } from 'temporal-polyfill';

type GenerateGoalsForTodayHandler = Db.Handler<Db.Requests.GetRecommendedGoals>;
type AutoCompleteGoalsHandler =
  Db.Handler<Db.Requests.GetAutoCompleteSuggestions>;
type RecordGoalsHandler = Db.Handler<Db.Requests.RecordGoalState>;
type GetSearchExampleHandler =
  Db.Handler<Db.Requests.GetExampleSearchGoalInstruction>;
type UpdateGoalsListHandler = Db.Handler<Db.Requests.UpdateGoals>;
type GetGoalByUuidHandler = Db.Handler<Db.Requests.GetGoalByUuid>;

export const recommendGoals: GenerateGoalsForTodayHandler = async (data) => {
  const { categories: categoriesArray, preferredInvolvementLevel } =
    data.message;
  const categories = new Set(categoriesArray);

  const today = Temporal.Now.plainDateISO();
  const oneWeekAgo = today.subtract({ days: 7 }).toString();
  const pastWeekRecords = await dexie.history
    .where('date')
    .between(oneWeekAgo, today.toString(), true, true)
    .toArray();

  const completedGoalUuidsFromYesterday = new Set<string>();
  const unfinishedGoalUuidsFromYesterday = new Set<string>();

  for (const record of pastWeekRecords) {
    for (const goalState of record.goalStates) {
      if (goalState.state === 'completed') {
        completedGoalUuidsFromYesterday.add(goalState.goal.uuid);
      } else {
        unfinishedGoalUuidsFromYesterday.add(goalState.goal.uuid);
      }
    }
  }

  const goals = shuffleArray(await dexie.goals.toArray());

  const finalResults: GoalProps[] = [];

  const preferredInvolvementLevelTier1: GoalProps[] = [];
  const preferredInvolvementLevelTier2: GoalProps[] = [];
  const preferredInvolvementLevelTier3: GoalProps[] = [];

  const unfinishedGoalsFromYesterday: GoalProps[] = [];
  const completedGoalsFromYesterday: GoalProps[] = [];

  const categoryMatchTier1: GoalProps[] = [];
  const categoryMatchTier2: GoalProps[] = [];
  const categoryMatchTier3: GoalProps[] = [];
  const categoryMatchTier4: GoalProps[] = [];

  for (let i = 0; i < goals.length; i++) {
    const goal = goals[i];

    if (completedGoalUuidsFromYesterday.has(goal.uuid)) {
      completedGoalsFromYesterday.push(goal);
      continue;
    }
    if (unfinishedGoalUuidsFromYesterday.has(goal.uuid)) {
      unfinishedGoalsFromYesterday.push(goal);
      continue;
    }

    let categoryMatchToGoal = 0;
    let categoryMatchToUser = 0;
    for (const category of goal.categories) {
      if (categories.has(category)) {
        categoryMatchToGoal++;
      }
    }

    for (const category of categories) {
      if (goal.categories.has(category)) {
        categoryMatchToUser++;
      }
    }

    const categoryMatchRatio =
      (categoryMatchToGoal / Math.max(1, goal.categories.size) +
        categoryMatchToUser / Math.max(1, categories.size)) /
      2;

    if (categoryMatchRatio > 0.95) {
      if (goal.involvement === preferredInvolvementLevel) {
        preferredInvolvementLevelTier1.push(goal);
      } else {
        categoryMatchTier1.push(goal);
      }
    } else if (categoryMatchRatio > 0.5) {
      if (goal.involvement === preferredInvolvementLevel) {
        preferredInvolvementLevelTier2.push(goal);
      } else {
        categoryMatchTier2.push(goal);
      }
    } else if (categoryMatchRatio > 0.25) {
      if (goal.involvement === preferredInvolvementLevel) {
        preferredInvolvementLevelTier3.push(goal);
      } else {
        categoryMatchTier3.push(goal);
      }
    } else {
      categoryMatchTier4.push(goal);
    }
  }

  finalResults.push(...preferredInvolvementLevelTier1.slice(0, 6));

  if (finalResults.length < 6) {
    finalResults.push(...unfinishedGoalsFromYesterday.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...preferredInvolvementLevelTier2.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...categoryMatchTier1.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...preferredInvolvementLevelTier3.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...categoryMatchTier2.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...categoryMatchTier3.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...categoryMatchTier4.slice(0, 6));
  }

  if (finalResults.length < 6) {
    finalResults.push(...completedGoalsFromYesterday);
  }

  return finalResults.slice(0, 6).map(serializeGoal);
};

const segmenter = new Intl.Segmenter('en-US', { granularity: 'word' });
const segment = (input: string) => {
  return [...segmenter.segment(input)]
    .filter((segment) => segment.isWordLike)
    .map((s) => s.segment);
};

interface RankedGoal {
  goal: GoalProps;
  rank: number;
}

/** Whether one of the words in `text` starts with `query`. */
const hasWordStartingWith = (text: string, query: string) => {
  return segment(text).some((word) => word.startsWith(query));
};

/**
 * How well a goal matches the whole query as typed, best first: its
 * instruction starts with it, then a word of the instruction or title does,
 * then the query names one of its categories, then it appears inside a word.
 * Null when the query appears nowhere.
 */
const patternMatchRank = (goal: GoalProps, queryLower: string) => {
  const title = goal.title.toLowerCase();
  const instruction = goal.instruction.toLowerCase();
  if (instruction.startsWith(queryLower)) return 0;
  if (hasWordStartingWith(instruction, queryLower)) return 1;
  if (hasWordStartingWith(title, queryLower)) return 2;
  const categories = [...goal.categories].map((name) => name.toLowerCase());
  if (categories.includes(queryLower)) return 3;
  if (title.includes(queryLower) || instruction.includes(queryLower)) return 4;
  return null;
};

export const autoCompleteGoals: AutoCompleteGoalsHandler = async (data) => {
  const { query, addedUuids, maxResults } = data.message;
  const goals = await dexie.goals.toArray();

  const queryLower = query.trim().toLowerCase();
  const queryWords = segment(queryLower);

  const patternMatchResults: RankedGoal[] = [];
  const instructionWordsMatchResults = [];
  const titleWordsMatchResults = [];

  // Every goal is looked at, so a better match later in the catalogue is
  // never hidden behind weaker ones found first.
  for (const goal of goals) {
    if (addedUuids.includes(goal.uuid)) continue;

    const rank = patternMatchRank(goal, queryLower);
    if (rank !== null) {
      patternMatchResults.push({ goal, rank });
      continue;
    }

    const goalInstructionLower = goal.instruction.toLowerCase();
    const instructionWords = segment(goalInstructionLower);
    const hasInstructionWordMatch = queryWords.every((word) =>
      instructionWords.some((iWord) => iWord.includes(word))
    );
    if (hasInstructionWordMatch) {
      instructionWordsMatchResults.push(goal);
      continue;
    }

    const titleWords = segment(goal.title.toLowerCase());
    const hasTitleWordsMatch = queryWords.every((word) =>
      titleWords.some((tWord) => tWord.includes(word))
    );
    if (hasTitleWordsMatch) titleWordsMatchResults.push(goal);
  }

  // Stable: goals that match equally well keep their catalogue order.
  patternMatchResults.sort((a, b) => a.rank - b.rank);

  const finalResults = [
    ...patternMatchResults.map((result) => result.goal),
    ...instructionWordsMatchResults,
    ...titleWordsMatchResults,
  ].slice(0, maxResults);

  return finalResults.map(serializeGoal);
};

export const recordGoalState: RecordGoalsHandler = async (data) => {
  const { goalStates, date } = data.message;
  if (goalStates.length === 0) return true;

  const sorted = [...goalStates].sort((a, b) => {
    const dateA = a.updatedAt
      ? new Date(a.updatedAt).getTime()
      : Number.POSITIVE_INFINITY;
    const dateB = b.updatedAt
      ? new Date(b.updatedAt).getTime()
      : Number.POSITIVE_INFINITY;
    return dateA - dateB;
  });
  const records = sorted.map((state) => ({
    ...state,
    goal: { ...state.goal, categories: new Set(state.goal.categories) },
  }));

  // One record per day. Saving the same day again (another tab rolled the
  // day over too, or a save was retried) replaces it instead of adding a
  // duplicate that would be counted twice in the insights.
  await dexie.transaction('rw', dexie.history, async () => {
    const existing = await dexie.history.where('date').equals(date).toArray();
    const uuid = existing[0]?.uuid ?? crypto.randomUUID();
    if (existing.length > 1) {
      await dexie.history.bulkDelete(existing.slice(1).map((r) => r.uuid));
    }
    await dexie.history.put({ uuid, date, goalStates: records });
  });
  return true;
};

export const getSearchExample: GetSearchExampleHandler = async (data) => {
  const { selected } = data.message;

  const array = shuffleArray(
    await dexie.goals.filter((g) => !selected.includes(g.uuid)).toArray()
  );

  const example = array[0];
  if (!example) return '';

  return example.instruction.toLowerCase();
};

export const updateGoalsList: UpdateGoalsListHandler = async (data) => {
  const { lastLoadedChunk, latestChunk, categoryList } = data.message;
  return updateGoalCatalogue(lastLoadedChunk, latestChunk, categoryList);
};

export const getGoalByUuid: GetGoalByUuidHandler = async (data) => {
  const { uuid } = data.message;
  const goal = await dexie.goals.where('uuid').equals(uuid).first();
  if (!goal) return null;

  return serializeGoal(goal);
};

/** Goals cross the worker boundary as plain JSON-friendly objects. */
function serializeGoal(goal: GoalProps): GoalPropsSerialized {
  return {
    ...goal,
    dateAdded: new Date(goal.dateAdded).toISOString(),
    categories: Array.from(goal.categories ?? []),
  };
}
