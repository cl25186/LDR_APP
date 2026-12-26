import { DateTime, Duration } from 'luxon';

// ---------------------------------------------------------------------------
// Time helpers. All timestamps are stored in UTC ISO; rendering is always
// converted into the relevant person's IANA zone.
// ---------------------------------------------------------------------------

export const nowUtc = () => DateTime.utc();

export function toZone(iso: string, timeZone: string): DateTime {
  return DateTime.fromISO(iso, { zone: timeZone });
}

export function clock(iso: string, timeZone: string): string {
  return toZone(iso, timeZone).toFormat('h:mm a');
}

export function localDayKey(iso: string, timeZone: string): string {
  return toZone(iso, timeZone).toFormat('yyyy-LL-dd');
}

export function todayKey(timeZone: string): string {
  return DateTime.now().setZone(timeZone).toFormat('yyyy-LL-dd');
}

export function friendlyDate(iso: string, timeZone: string): string {
  const dt = toZone(iso, timeZone);
  const today = DateTime.now().setZone(timeZone).startOf('day');
  const thatDay = dt.startOf('day');
  const diff = Math.round(thatDay.diff(today, 'days').days);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return dt.toFormat('ccc, LLL d');
}

/** Countdown segments from now until the target instant. */
export function countdownTo(targetIso: string): { days: number; hours: number; minutes: number; totalMs: number } {
  const diff = DateTime.fromISO(targetIso).diff(DateTime.utc(), ['days', 'hours', 'minutes']);
  const totalMs = Math.max(0, DateTime.fromISO(targetIso).toMillis() - Date.now());
  return {
    days: Math.max(0, Math.floor(diff.days)),
    hours: Math.max(0, Math.floor(diff.hours)),
    minutes: Math.max(0, Math.floor(diff.minutes)),
    totalMs,
  };
}

/** True when the partner's local time is typically asleep (11pm–7am). */
export function isProbablyAsleep(isoNow: string, timeZone: string): boolean {
  const dt = toZone(isoNow, timeZone);
  const h = dt.hour;
  return h >= 23 || h < 7;
}

export function minutesToLabel(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function shortZone(timeZone: string): string {
  return DateTime.now().setZone(timeZone).toFormat('ZZZZ');
}

/** e.g. "Tue, Dec 19 · 8:00 PM" */
export function flightTimeLabel(iso: string, timeZone: string): string {
  return toZone(iso, timeZone).toFormat('ccc, LLL d · h:mm a');
}

export function durationMsToLabel(ms: number): string {
  return Duration.fromMillis(ms).toFormat("m:ss");
}
