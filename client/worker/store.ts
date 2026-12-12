// Users and their scheduled notifications, kept in D1.
import {
  localTime,
  type NotificationDetails,
  type UserRegistration,
} from './messages';

export interface StoredSchedule {
  hours: number;
  minutes: number;
  notification_data: NotificationDetails | null;
}

export interface StoredUser {
  uuid: string;
  timezone: string;
  device_token: string;
  scheduled_notifications: StoredSchedule[];
}

interface DeviceTokenRow {
  device_token: string;
}

interface TimeZoneRow {
  timezone: string;
}

interface DueRow {
  uuid: string;
  device_token: string;
  notification: string;
}

export interface DueNotification {
  uuid: string;
  device_token: string;
  details: NotificationDetails;
}

/** Replaces a user's registration and schedule in one transaction. */
export async function saveUser(db: D1Database, user: UserRegistration) {
  const statements = [
    db
      .prepare(
        `INSERT INTO users (uuid, timezone, device_token, updated_at)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (uuid) DO UPDATE SET
           timezone = excluded.timezone,
           device_token = excluded.device_token,
           updated_at = excluded.updated_at`
      )
      .bind(user.uuid, user.timezone, user.device_token, Date.now()),
    db
      .prepare('DELETE FROM scheduled_notifications WHERE user_uuid = ?1')
      .bind(user.uuid),
    ...user.scheduled_notifications.map((item) =>
      db
        .prepare(
          `INSERT INTO scheduled_notifications (user_uuid, hours, minutes, notification)
           VALUES (?1, ?2, ?3, ?4)`
        )
        .bind(
          user.uuid,
          item.hours,
          item.minutes,
          item.notification_data ? JSON.stringify(item.notification_data) : null
        )
    ),
  ];
  await db.batch(statements);
}

export async function deleteUser(db: D1Database, uuid: string) {
  await db.batch([
    db
      .prepare('DELETE FROM scheduled_notifications WHERE user_uuid = ?1')
      .bind(uuid),
    db.prepare('DELETE FROM users WHERE uuid = ?1').bind(uuid),
  ]);
}

export async function findDeviceToken(db: D1Database, uuid: string) {
  const row = await db
    .prepare('SELECT device_token FROM users WHERE uuid = ?1')
    .bind(uuid)
    .first<DeviceTokenRow>();
  return row?.device_token ?? null;
}

/** Every user with their schedule, for the admin listing. */
export async function listUsers(db: D1Database): Promise<StoredUser[]> {
  const [users, scheduled] = await db.batch<Record<string, unknown>>([
    db.prepare(
      'SELECT uuid, timezone, device_token FROM users ORDER BY updated_at DESC LIMIT 1000'
    ),
    db.prepare(
      'SELECT user_uuid, hours, minutes, notification FROM scheduled_notifications'
    ),
  ]);
  const byUser = new Map<string, StoredUser>();
  for (const row of users.results) {
    const uuid = row.uuid as string;
    byUser.set(uuid, {
      uuid,
      timezone: row.timezone as string,
      device_token: row.device_token as string,
      scheduled_notifications: [],
    });
  }
  for (const row of scheduled.results) {
    byUser.get(row.user_uuid as string)?.scheduled_notifications.push({
      hours: row.hours as number,
      minutes: row.minutes as number,
      notification_data: row.notification
        ? (JSON.parse(row.notification as string) as NotificationDetails)
        : null,
    });
  }
  return [...byUser.values()];
}

/**
 * Notifications due at `instant`: for each time zone with users, those
 * scheduled at the hour and minute it is there.
 */
export async function findDueNotifications(
  db: D1Database,
  instant: Date
): Promise<DueNotification[]> {
  const zones = await db
    .prepare('SELECT DISTINCT timezone FROM users')
    .all<TimeZoneRow>();
  if (zones.results.length === 0) return [];
  const queries = zones.results.map(({ timezone }) => {
    const { hours, minutes } = localTime(instant, timezone);
    return db
      .prepare(
        `SELECT u.uuid, u.device_token, s.notification
         FROM scheduled_notifications s
         JOIN users u ON u.uuid = s.user_uuid
         WHERE u.timezone = ?1 AND s.hours = ?2 AND s.minutes = ?3
           AND s.notification IS NOT NULL`
      )
      .bind(timezone, hours, minutes);
  });
  const results = await db.batch<DueRow>(queries);
  return results.flatMap((result) =>
    result.results.map((row) => ({
      uuid: row.uuid,
      device_token: row.device_token,
      details: JSON.parse(row.notification) as NotificationDetails,
    }))
  );
}
