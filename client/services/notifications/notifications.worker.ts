import { handlePushNotification } from './push';
import {
  startScheduleLoop,
  stopScheduleLoop,
  updateScheduledNotifications,
} from './schedule';
import { channelReceiver } from '#/library/bridge';
import { handleNotificationClick } from './notification-click';

self.addEventListener('push', handlePushNotification);
self.addEventListener('notificationclick', handleNotificationClick);
channelReceiver('notifications', {
  ping: async () => 'pong',
  startScheduleLoop,
  stopScheduleLoop,
  updateScheduledNotifications,
});
