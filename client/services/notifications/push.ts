import { BADGE_URL } from '#/data/constants';
import type {
  FullNotificationOptions,
  NotificationAction,
  NotificationData,
  PushEvent,
} from './types';

declare global {
  interface Window {
    registration: ServiceWorkerRegistration;
    pushManager: PushManager;
    notifications: Notification;
    clients: WindowClientsLike;
  }

  interface WindowClientsLike {
    openWindow: (url: string) => Promise<unknown>;
  }
}

export async function handlePushNotification(
  event: PushEvent<NotificationData>
) {
  if (!event.data) return;

  const payload = event.data.json();
  const { notification, data } = payload;
  if (!notification) return;

  const title = notification.title ?? 'Enjoy Your Day';
  const body =
    notification.body ?? 'This is a push message from Enjoy Your Day.';
  const icon = notification.icon ?? data?.icon;
  const image = notification.image ?? data?.image;
  const actions = readActions(data?.actions);
  const requireInteraction = data?.requireInteraction ?? false;
  const silent = data?.silent ?? false;
  const vibrate = data?.vibrate ?? [];
  const badge = data?.badge ?? BADGE_URL;
  const url = data?.url;

  const options: Partial<FullNotificationOptions> = {
    body,
    icon,
    image,
    actions,
    badge,
    requireInteraction,
    silent,
    vibrate,
    data: { url },
  };
  await self.registration.showNotification(title, options);
}

/** FCM data values are strings, so actions may arrive as JSON. */
function readActions(actions: unknown): NotificationAction[] {
  if (Array.isArray(actions)) return actions as NotificationAction[];
  if (typeof actions !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(actions);
    return Array.isArray(parsed) ? (parsed as NotificationAction[]) : [];
  } catch {
    return [];
  }
}
