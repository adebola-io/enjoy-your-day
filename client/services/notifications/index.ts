import { API_URL, BADGE_URL } from '#/data/constants';
import type { AppState, MorningTime } from '#/data/state';
import { channelSender } from '#/library/bridge';
import workerUrl from './notifications.worker?worker&url';
import type {
  FullNotificationOptions,
  Notifications,
  ScheduledNotification,
} from './types';

let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;
let registration: Promise<void> | null = null;
let send: Notifications.Fn | null = null;

function toNotificationsWorker<T extends Notifications.Requests.Request>(
  message: T
) {
  send ??= channelSender<Notifications.Fn>('notifications');
  return send(message);
}

/** Sends the reminders the notification service should schedule. */
export function scheduleNotifications(
  scheduled_notifications: ScheduledNotification[]
) {
  return toNotificationsWorker({
    type: 'updateScheduledNotifications',
    scheduled_notifications,
  });
}

/** Shows a notification, if the user has turned notifications on. */
export async function triggerNotification(
  state: AppState,
  options: FullNotificationOptions
) {
  if (!state.notificationsEnabled.get()) return;
  await registration?.catch(() => {});
  if (!serviceWorkerRegistration) return;
  const { title, ...rest } = options;
  try {
    await serviceWorkerRegistration.showNotification(title, {
      badge: BADGE_URL,
      ...rest,
    });
  } catch (error) {
    console.error('Unable to show notification:', error);
  }
}

/** Push delivery is not wired to a backend yet. */
export async function subscribeToPushNotifications() {}

export async function disableNotifications() {
  if (!API_URL) return;
  await toNotificationsWorker({ type: 'stopScheduleLoop', apiUrl: API_URL });
}

async function register() {
  if (!('serviceWorker' in navigator)) {
    console.warn('Service workers are not supported in this browser.');
    return;
  }
  serviceWorkerRegistration = await navigator.serviceWorker.register(
    workerUrl,
    { type: 'module' }
  );
}

/** Registers the notification service worker once per page. */
export function registerNotificationServiceWorker() {
  registration ??= register().catch((error) => {
    registration = null;
    console.error('Could not register the notification service.', error);
  });
  return registration;
}

export async function unregisterNotificationServiceWorker() {
  await registration?.catch(() => {});
  await serviceWorkerRegistration?.unregister();
  serviceWorkerRegistration = null;
  registration = null;
}

export async function refreshNotificationsServiceWorker() {
  await unregisterNotificationServiceWorker();
  await disableNotifications().catch((error) => console.error(error));
  await registerNotificationServiceWorker();
}

export async function setDefaultNotifications(morningTime: MorningTime) {
  const { hours, minutes } = morningTime;
  await scheduleNotifications([
    {
      hours,
      minutes,
      notification_data: {
        title: 'Good Morning 💫',
        body: 'What will you do today?',
        url: window.location.origin,
      },
    },
  ]);
}
