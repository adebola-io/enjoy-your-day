import { describe, expect, it } from 'vitest';
import {
  checkRegistration,
  checkSendRequest,
  isTimeZone,
  localTime,
  sameSecret,
  toFcmData,
} from '../worker/messages';

const registration = (data: Record<string, unknown>) => ({
  uuid: 'user-1',
  data: {
    timezone: 'Africa/Lagos',
    device_token: 'token',
    scheduled_notifications: [],
    ...data,
  },
});

describe('registration checks', () => {
  it('accepts the shape the app sends', () => {
    const checked = checkRegistration(
      registration({
        scheduled_notifications: [
          {
            hours: 7,
            minutes: 30,
            notification_data: { title: 'Hi', body: 'There' },
          },
          { hours: 23, minutes: 59 },
        ],
      })
    );
    expect(checked.ok).toBe(true);
  });

  it('rejects what the Rust server rejected', () => {
    const cases = [
      registration({ timezone: 'Mars/Base' }),
      registration({ device_token: '' }),
      registration({ scheduled_notifications: [{ hours: 24, minutes: 0 }] }),
      registration({ scheduled_notifications: [{ hours: 1, minutes: 60 }] }),
      registration({ scheduled_notifications: [{ hours: 1.5, minutes: 0 }] }),
      { uuid: 'user-1' },
      null,
    ];
    for (const body of cases) expect(checkRegistration(body).ok).toBe(false);
  });

  it('limits the schedule length', () => {
    const many = Array.from({ length: 49 }, () => ({ hours: 1, minutes: 1 }));
    expect(
      checkRegistration(registration({ scheduled_notifications: many })).ok
    ).toBe(false);
  });

  it('checks notification requests', () => {
    const ok = {
      admin_password: 'p',
      user_uuid: 'u',
      notification_data: { title: 't', body: 'b' },
    };
    expect(checkSendRequest(ok).ok).toBe(true);
    expect(
      checkSendRequest({ ...ok, notification_data: { title: 't' } }).ok
    ).toBe(false);
    expect(
      checkSendRequest({
        ...ok,
        notification_data: {
          title: 't',
          body: 'b',
          actions: [{ action: 'a' }],
        },
      }).ok
    ).toBe(false);
  });
});

describe('time zones', () => {
  it('knows real time zones only', () => {
    expect(isTimeZone('Africa/Lagos')).toBe(true);
    expect(isTimeZone('UTC')).toBe(true);
    expect(isTimeZone('Nowhere/Land')).toBe(false);
    expect(isTimeZone(5)).toBe(false);
  });

  it('gives the local hour and minute, across daylight saving', () => {
    const winter = new Date('2026-01-15T06:30:00Z');
    const summer = new Date('2026-07-15T06:30:00Z');
    expect(localTime(winter, 'Africa/Lagos')).toEqual({
      hours: 7,
      minutes: 30,
    });
    expect(localTime(winter, 'Europe/London')).toEqual({
      hours: 6,
      minutes: 30,
    });
    expect(localTime(summer, 'Europe/London')).toEqual({
      hours: 7,
      minutes: 30,
    });
    expect(localTime(winter, 'Asia/Kolkata')).toEqual({
      hours: 12,
      minutes: 0,
    });
    expect(localTime(new Date('2026-01-15T00:05:00Z'), 'UTC')).toEqual({
      hours: 0,
      minutes: 5,
    });
  });
});

describe('FCM data', () => {
  it('sends every value as a string', () => {
    const data = toFcmData({
      title: 't',
      body: 'b',
      url: '/home',
      actions: [{ action: 'open', title: 'Open', icon: '/i.png' }],
      extra_data: { streak: 3 },
    });
    expect(data).toEqual({
      url: '/home',
      actions: '[{"action":"open","title":"Open","icon":"/i.png"}]',
      extra_data: '{"streak":3}',
    });
    expect(
      Object.values(data).every((value) => typeof value === 'string')
    ).toBe(true);
  });
});

describe('secrets', () => {
  it('matches only the exact secret, and never an unset one', () => {
    expect(sameSecret('pass', 'pass')).toBe(true);
    expect(sameSecret('pass', 'pas')).toBe(false);
    expect(sameSecret('', '')).toBe(false);
    expect(sameSecret('pass', undefined)).toBe(false);
  });
});
