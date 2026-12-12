// Request bodies accepted by the notification API, and their checks. Kept
// free of Workers APIs so they can be unit-tested in Node.

export interface NotificationAction {
  action: string;
  title: string;
  icon: string;
}

export interface NotificationDetails {
  title: string;
  body: string;
  badge?: string;
  icon?: string;
  image?: string;
  url?: string;
  actions?: NotificationAction[];
  extra_data?: unknown;
}

export interface ScheduledNotification {
  hours: number;
  minutes: number;
  notification_data?: NotificationDetails | null;
}

export interface UserRegistration {
  uuid: string;
  timezone: string;
  device_token: string;
  scheduled_notifications: ScheduledNotification[];
}

export interface SendNotificationRequest {
  admin_password: string;
  user_uuid: string;
  notification_data: NotificationDetails;
}

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

const MAX_SCHEDULED = 48;
const MAX_TEXT = 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown, max = MAX_TEXT): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}

function optionalText(value: unknown) {
  if (value === undefined || value === null) return true;
  return isText(value);
}

/** Whether `timezone` is an IANA time zone the runtime knows. */
export function isTimeZone(timezone: unknown): timezone is string {
  if (!isText(timezone, 100)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function isAction(value: unknown): value is NotificationAction {
  if (!isRecord(value)) return false;
  return isText(value.action) && isText(value.title) && isText(value.icon);
}

export function checkNotificationDetails(
  value: unknown
): Checked<NotificationDetails> {
  if (!isRecord(value)) return { ok: false, error: 'Notification is missing.' };
  if (!isText(value.title) || !isText(value.body)) {
    return { ok: false, error: 'A notification needs a title and a body.' };
  }
  for (const key of ['badge', 'icon', 'image', 'url'] as const) {
    if (!optionalText(value[key])) {
      return { ok: false, error: `Invalid notification ${key}.` };
    }
  }
  const actions = value.actions;
  if (actions !== undefined && actions !== null) {
    if (
      !Array.isArray(actions) ||
      actions.length > 3 ||
      !actions.every(isAction)
    ) {
      return { ok: false, error: 'Invalid notification actions.' };
    }
  }
  return { ok: true, value: value as unknown as NotificationDetails };
}

function checkScheduled(value: unknown): Checked<ScheduledNotification> {
  if (!isRecord(value))
    return { ok: false, error: 'Invalid scheduled notification.' };
  const { hours, minutes } = value;
  if (
    !Number.isInteger(hours) ||
    (hours as number) < 0 ||
    (hours as number) > 23
  ) {
    return { ok: false, error: `Invalid hour: ${String(hours)}` };
  }
  if (
    !Number.isInteger(minutes) ||
    (minutes as number) < 0 ||
    (minutes as number) > 59
  ) {
    return { ok: false, error: `Invalid minute: ${String(minutes)}` };
  }
  const data = value.notification_data;
  if (data === undefined || data === null) {
    return {
      ok: true,
      value: { hours: hours as number, minutes: minutes as number },
    };
  }
  const details = checkNotificationDetails(data);
  if (!details.ok) return details;
  return {
    ok: true,
    value: {
      hours: hours as number,
      minutes: minutes as number,
      notification_data: details.value,
    },
  };
}

/** `POST /register`: `{ uuid, data: { timezone, device_token, scheduled_notifications } }`. */
export function checkRegistration(body: unknown): Checked<UserRegistration> {
  if (!isRecord(body) || !isText(body.uuid, 100) || !isRecord(body.data)) {
    return { ok: false, error: 'Expected { uuid, data }.' };
  }
  const { timezone, device_token, scheduled_notifications } = body.data;
  if (!isTimeZone(timezone)) {
    return { ok: false, error: `Invalid timezone: ${String(timezone)}` };
  }
  if (!isText(device_token, 4096)) {
    return { ok: false, error: 'A device token is required.' };
  }
  const list = scheduled_notifications ?? [];
  if (!Array.isArray(list) || list.length > MAX_SCHEDULED) {
    return { ok: false, error: 'Invalid scheduled notifications.' };
  }
  const scheduled: ScheduledNotification[] = [];
  for (const item of list) {
    const checked = checkScheduled(item);
    if (!checked.ok) return checked;
    scheduled.push(checked.value);
  }
  return {
    ok: true,
    value: {
      uuid: body.uuid,
      timezone,
      device_token,
      scheduled_notifications: scheduled,
    },
  };
}

/** `POST /notify`: `{ admin_password, user_uuid, notification_data }`. */
export function checkSendRequest(
  body: unknown
): Checked<SendNotificationRequest> {
  if (
    !isRecord(body) ||
    typeof body.admin_password !== 'string' ||
    !isText(body.user_uuid, 100)
  ) {
    return {
      ok: false,
      error: 'Expected { admin_password, user_uuid, notification_data }.',
    };
  }
  const details = checkNotificationDetails(body.notification_data);
  if (!details.ok) return details;
  return {
    ok: true,
    value: {
      admin_password: body.admin_password,
      user_uuid: body.user_uuid,
      notification_data: details.value,
    },
  };
}

/** The hour and minute it is in `timezone` at `instant`. */
export function localTime(instant: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const hours = Number(parts.find((part) => part.type === 'hour')?.value);
  const minutes = Number(parts.find((part) => part.type === 'minute')?.value);
  return { hours, minutes };
}

/**
 * FCM data values must be strings: plain fields are kept, structured ones
 * (actions, extra data) are sent as JSON.
 */
export function toFcmData(
  details: NotificationDetails
): Record<string, string> {
  const data: Record<string, string> = {};
  for (const key of ['badge', 'icon', 'image', 'url'] as const) {
    const value = details[key];
    if (value) data[key] = value;
  }
  if (details.actions?.length) data.actions = JSON.stringify(details.actions);
  if (details.extra_data !== undefined && details.extra_data !== null) {
    data.extra_data = JSON.stringify(details.extra_data);
  }
  return data;
}

/** Compares secrets without leaking where they first differ. */
export function sameSecret(given: string, expected: string | undefined) {
  if (!expected) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return difference === 0;
}
