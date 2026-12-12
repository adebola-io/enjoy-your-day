import { Temporal } from 'temporal-polyfill';

/**
 * Reads a stored timestamp as a local date and time. Timestamps are written
 * as plain local date-times, but an instant (with `Z` or an offset) is
 * converted to local time too. Returns `null` for anything unreadable, so a
 * single bad record cannot break a whole screen.
 */
export function parseLocalDateTime(
  stamp: string
): Temporal.PlainDateTime | null {
  try {
    return Temporal.PlainDateTime.from(stamp);
  } catch {
    const date = new Date(stamp);
    if (Number.isNaN(date.getTime())) return null;
    return Temporal.PlainDateTime.from({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    });
  }
}
