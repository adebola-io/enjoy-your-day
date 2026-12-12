import { describe, expect, it } from 'vitest';
import { parseLocalDateTime } from '#/library/time';

describe('parseLocalDateTime', () => {
  it('reads the stored local format', () => {
    expect(parseLocalDateTime('2026-12-12T07:30:00')?.hour).toBe(7);
  });

  it('converts instants to local time instead of failing', () => {
    const stamp = '2026-12-12T07:30:00.000Z';
    expect(parseLocalDateTime(stamp)?.hour).toBe(new Date(stamp).getHours());
  });

  it('returns null for unreadable stamps', () => {
    expect(parseLocalDateTime('yesterday')).toBeNull();
    expect(parseLocalDateTime('')).toBeNull();
  });
});
