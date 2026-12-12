import Dexie from 'dexie';
import type {
  GoalProps,
  HistoryRecord,
  UserMetadata,
} from '../../data/entities';

interface EnjoyYourDayTables {
  goals: Dexie.Table<GoalProps, string>;
  history: Dexie.Table<HistoryRecord, string>;
  userMetadata: Dexie.Table<UserMetadata, string>;
}

export const dexie = new Dexie('enjoy-your-day') as Dexie & EnjoyYourDayTables;

dexie.version(1).stores({
  goals:
    'uuid, dateAdded, title, instruction, recommendability, involvement, *categories',
  history: 'uuid, date, goalSets',
  userMetadata: 'uuid, name, startDate',
});
