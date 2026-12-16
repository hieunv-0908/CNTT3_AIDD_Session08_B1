import { describe, expect, it } from 'vitest';
import {
  addDaysLocal,
  formatDisplayDate,
  formatDurationClock,
  getLast7LocalDateKeys,
  getLocalDateKey,
  localDateFromIso,
} from './date';

describe('date utilities (local timezone safe)', () => {
  it('formats YYYY-MM-DD using local calendar components, not UTC', () => {
    const earlyMorning = new Date(2026, 11, 15, 0, 5, 0);
    const lateNight = new Date(2026, 11, 15, 23, 55, 0);
    expect(getLocalDateKey(earlyMorning)).toBe('2026-12-15');
    expect(getLocalDateKey(lateNight)).toBe('2026-12-15');
  });

  it('extracts local YYYY-MM-DD from ISO timestamp across timezone boundary', () => {
    const localMidnight = new Date(2026, 11, 15, 0, 5, 0);
    expect(localDateFromIso(localMidnight.toISOString())).toBe('2026-12-15');
    expect(localDateFromIso(null)).toBeNull();
    expect(localDateFromIso('invalid-date')).toBeNull();
  });

  it('computes previous 7 local days ending at todayKey', () => {
    expect(addDaysLocal('2026-12-01', -1)).toBe('2026-11-30');
    expect(getLast7LocalDateKeys('2026-12-15')).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
    ]);
  });

  it('formats display date badges and mm:ss countdown clock', () => {
    expect(formatDisplayDate('2026-12-15', '2026-12-15')).toBe('Hôm nay');
    expect(formatDisplayDate('2026-12-16', '2026-12-15')).toBe('Ngày mai');
    expect(formatDisplayDate('2026-12-18', '2026-12-15')).toBe('18/12');
    expect(formatDurationClock(18 * 60 * 1000 + 42 * 1000)).toBe('18:42');
    expect(formatDurationClock(500)).toBe('00:01');
    expect(formatDurationClock(0)).toBe('00:00');
  });
});
