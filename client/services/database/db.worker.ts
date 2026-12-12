import { serveWorker } from '#/library/bridge';
import {
  autoCompleteGoals,
  getGoalByUuid,
  getSearchExample,
  recommendGoals,
  recordGoalState,
  updateGoalsList,
} from './goals';
import { insightsHistory, insightsOverview } from './insights';
import {
  getDeviceToken,
  getUserUuid,
  recordUserMetadata,
  resetAllData,
  storeDeviceToken,
  updateUsername,
} from './settings';
import type { Db } from './types';

const handlers: Db.MessageHandlerMap = {
  echo: async (data) => data.message.value,
  ping: async () => 'pong',

  'goals.today': recommendGoals,
  'goals.autocomplete': autoCompleteGoals,
  'goals.record': recordGoalState,
  'goals.search-example': getSearchExample,
  'goals.update': updateGoalsList,
  'goals.get': getGoalByUuid,

  'insights.overview': insightsOverview,
  'insights.history': insightsHistory,

  'metadata.record': recordUserMetadata,
  'metadata.update.username': updateUsername,
  'metadata.reset': resetAllData,
  'metadata.uuid': getUserUuid,
  'metadata.store.deviceToken': storeDeviceToken,
  'metadata.get.deviceToken': getDeviceToken,
};

serveWorker(handlers);
