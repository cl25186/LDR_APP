import {
  busyStateNow,
  busyWindows,
  dayLabel,
  findOverlapsByZone,
  freeWindows,
  minutesToClock,
} from '../availability';
import { ScheduleBlock } from '../../domain/models';
import { countdownTo, isProbablyAsleep, minutesToLabel } from '../time';

const block = (userId: string, dayOfWeek: number, startMinute: number, endMinute: number): ScheduleBlock => ({
  id: `${userId}_${dayOfWeek}_${startMinute}`,
  userId,
  dayOfWeek,
  startMinute,
  endMinute,
  category: 'work',
  label: 'Work',
});

describe('availability', () => {
  it('filters and sorts busy windows for a day', () => {
    const windows = busyWindows(
      [block('me', 1, 14 * 60, 16 * 60), block('me', 1, 9 * 60, 12 * 60), block('me', 2, 9 * 60, 10 * 60)],
      1,
    );
    expect(windows).toEqual([
      { startMinute: 9 * 60, endMinute: 12 * 60 },
      { startMinute: 14 * 60, endMinute: 16 * 60 },
    ]);
  });

  it('computes free windows around busy blocks', () => {
    const free = freeWindows([block('me', 1, 9 * 60, 17 * 60)], 1);
    expect(free).toEqual([
      { startMinute: 0, endMinute: 9 * 60 },
      { startMinute: 17 * 60, endMinute: 24 * 60 },
    ]);
  });

  it('reports free-now vs busy-until', () => {
    expect(busyStateNow([block('me', 1, 9 * 60, 17 * 60)], 1, 10 * 60)).toEqual({
      freeNow: false,
      busyUntilMinute: 17 * 60,
      busyUntilLabel: '5:00 PM',
    });
    expect(busyStateNow([block('me', 1, 9 * 60, 17 * 60)], 1, 18 * 60)).toEqual({ freeNow: true });
  });

  it('finds time-zone-correct overlaps between two schedules', () => {
    const me = [
      block('me', 1, 9 * 60, 17 * 60),
      block('me', 2, 9 * 60, 17 * 60),
      block('me', 3, 9 * 60, 17 * 60),
    ];
    const partner = [
      block('partner', 1, 10 * 60, 18 * 60),
      block('partner', 2, 10 * 60, 18 * 60),
      block('partner', 3, 10 * 60, 18 * 60),
    ];
    const overlaps = findOverlapsByZone(me, partner, 'America/New_York', 'America/Los_Angeles');
    expect(overlaps.length).toBeGreaterThan(0);
    expect(overlaps[0]).toHaveProperty('startLabel');
    expect(overlaps[0].durationMin).toBeGreaterThanOrEqual(30);
  });

  it('formats minutes and day labels', () => {
    expect(minutesToClock(9 * 60)).toBe('9:00 AM');
    expect(minutesToClock(17 * 60)).toBe('5:00 PM');
    expect(dayLabel(0)).toBe('Sun');
    expect(dayLabel(6)).toBe('Sat');
  });
});

describe('time', () => {
  it('produces a future countdown', () => {
    const target = new Date(Date.now() + 2 * 86_400_000 + 3 * 3_600_000).toISOString();
    const cd = countdownTo(target);
    expect(cd.days).toBeGreaterThanOrEqual(1);
    expect(cd.totalMs).toBeGreaterThan(0);
  });

  it('detects sleep hours in a zone', () => {
    // 3am in New York on a fixed date
    const iso = new Date('2026-12-19T08:00:00.000Z').toISOString(); // 3am ET
    expect(isProbablyAsleep(iso, 'America/New_York')).toBe(true);
    const afternoon = new Date('2026-12-19T20:00:00.000Z').toISOString(); // 3pm ET
    expect(isProbablyAsleep(afternoon, 'America/New_York')).toBe(false);
  });

  it('labels minute durations', () => {
    expect(minutesToLabel(45)).toBe('45m');
    expect(minutesToLabel(60)).toBe('1h');
    expect(minutesToLabel(90)).toBe('1h 30m');
  });
});
