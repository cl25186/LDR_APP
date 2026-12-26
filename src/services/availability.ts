import { ScheduleBlock } from '../domain/models';
import { DateTime } from 'luxon';

// ---------------------------------------------------------------------------
// Availability engine: turns repeating schedule blocks into free windows,
// overlaps, and "free now / busy until" answers. Pure functions — unit-testable.
// ---------------------------------------------------------------------------

export interface Window {
  startMinute: number;
  endMinute: number;
}

export interface FreeOverlap {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  durationMin: number;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const dayLabel = (dayOfWeek: number) => DAYS[dayOfWeek];

export function busyWindows(blocks: ScheduleBlock[], dayOfWeek: number): Window[] {
  return blocks
    .filter((b) => b.dayOfWeek === dayOfWeek)
    .map((b) => ({ startMinute: b.startMinute, endMinute: b.endMinute }))
    .sort((a, b) => a.startMinute - b.startMinute);
}

function merge(windows: Window[]): Window[] {
  const sorted = [...windows].sort((a, b) => a.startMinute - b.startMinute);
  const merged: Window[] = [];
  for (const w of sorted) {
    const last = merged[merged.length - 1];
    if (last && w.startMinute <= last.endMinute) {
      last.endMinute = Math.max(last.endMinute, w.endMinute);
    } else {
      merged.push({ ...w });
    }
  }
  return merged;
}

/** Free windows for one person on a given day, inside [0, 24h). */
export function freeWindows(blocks: ScheduleBlock[], dayOfWeek: number): Window[] {
  const busy = merge(busyWindows(blocks, dayOfWeek));
  const free: Window[] = [];
  let cursor = 0;
  for (const b of busy) {
    if (b.startMinute > cursor) free.push({ startMinute: cursor, endMinute: b.startMinute });
    cursor = Math.max(cursor, b.endMinute);
  }
  if (cursor < 24 * 60) free.push({ startMinute: cursor, endMinute: 24 * 60 });
  return free;
}

export function findOverlaps(me: ScheduleBlock[], partner: ScheduleBlock[]): FreeOverlap[] {
  const results: FreeOverlap[] = [];
  for (let d = 0; d < 7; d++) {
    const a = freeWindows(me, d);
    const b = freeWindows(partner, d);
    for (const x of a) {
      for (const y of b) {
        const start = Math.max(x.startMinute, y.startMinute);
        const end = Math.min(x.endMinute, y.endMinute);
        if (end - start >= 30) {
          results.push({ dayOfWeek: d, startMinute: start, endMinute: end, durationMin: end - start });
        }
      }
    }
  }
  return results.sort((p, q) => p.durationMin - q.durationMin);
}

/** Best call times = the three longest overlaps. */
export function bestCallTimes(me: ScheduleBlock[], partner: ScheduleBlock[]): FreeOverlap[] {
  return findOverlaps(me, partner).slice(-3).reverse();
}

export interface BusyState {
  freeNow: boolean;
  busyUntilMinute?: number;
  busyUntilLabel?: string;
}

/** "Free now / busy until X" in the given zone. */
export function busyStateNow(
  blocks: ScheduleBlock[],
  dayOfWeek: number,
  minuteOfDay: number,
): BusyState {
  const busy = merge(busyWindows(blocks, dayOfWeek));
  for (const b of busy) {
    if (minuteOfDay >= b.startMinute && minuteOfDay < b.endMinute) {
      return {
        freeNow: false,
        busyUntilMinute: b.endMinute,
        busyUntilLabel: minutesToClock(b.endMinute),
      };
    }
  }
  return { freeNow: true };
}

export function minutesToClock(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export interface ZoneOverlap {
  dayOfWeek: number;
  startLabel: string;
  endLabel: string;
  durationMin: number;
}

/**
 * Time-zone-correct overlap search: for each calendar day in `meZone`,
 * converts each partner's free windows to UTC, intersects, then renders the
 * result back in `meZone` wall-clock time.
 */
export function findOverlapsByZone(
  meBlocks: ScheduleBlock[],
  partnerBlocks: ScheduleBlock[],
  meZone: string,
  partnerZone: string,
): ZoneOverlap[] {
  const ref = DateTime.now().setZone(meZone).startOf('day');
  const results: ZoneOverlap[] = [];
  for (let d = 0; d < 7; d++) {
    const meDay = ref.plus({ days: d });
    const partnerDay = DateTime.fromObject(
      { year: meDay.year, month: meDay.month, day: meDay.day },
      { zone: partnerZone },
    );
    const meFree = freeWindows(meBlocks, d);
    const partnerFree = freeWindows(partnerBlocks, d);

    const meUtc = meFree.map((w) => ({
      start: meDay.plus({ minutes: w.startMinute }).toUTC().toMillis(),
      end: meDay.plus({ minutes: w.endMinute }).toUTC().toMillis(),
    }));
    const partnerUtc = partnerFree.map((w) => ({
      start: partnerDay.plus({ minutes: w.startMinute }).toUTC().toMillis(),
      end: partnerDay.plus({ minutes: w.endMinute }).toUTC().toMillis(),
    }));

    for (const a of meUtc) {
      for (const b of partnerUtc) {
        const start = Math.max(a.start, b.start);
        const end = Math.min(a.end, b.end);
        if (end - start >= 30 * 60_000) {
          results.push({
            dayOfWeek: d,
            startLabel: DateTime.fromMillis(start, { zone: meZone }).toFormat('h:mm a'),
            endLabel: DateTime.fromMillis(end, { zone: meZone }).toFormat('h:mm a'),
            durationMin: Math.round((end - start) / 60_000),
          });
        }
      }
    }
  }
  return results.sort((p, q) => p.durationMin - q.durationMin);
}

export function minuteOfDayInZone(timeZone: string): number {
  const now = DateTime.now().setZone(timeZone);
  return now.hour * 60 + now.minute;
}

export function dayOfWeekInZone(timeZone: string): number {
  return DateTime.now().setZone(timeZone).weekday % 7; // Luxon weekday 7 = Sunday → 0
}
