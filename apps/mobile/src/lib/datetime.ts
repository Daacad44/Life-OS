/**
 * Dates, always in the user's timezone.
 *
 * The backend currently derives "today" from `toISOString().slice(0, 10)`,
 * which is UTC. For a user in Mogadishu (UTC+3) that shows the previous day
 * between local midnight and 03:00; west of Greenwich it shows tomorrow from
 * the early evening onward — exactly the hours people plan in.
 *
 * Everything here takes the timezone explicitly so that bug cannot be repeated
 * on the client, and so the same code gives the same answer on a phone whose
 * system clock is set to somewhere else.
 */

/** YYYY-MM-DD for the given instant *in that timezone*, not in UTC. */
export function localDateKey(date: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD, which saves reassembling the parts by hand.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/** "Sunday 6 December" — the heading under which a day's work sits. */
export function localDateLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}

/** "21:30". 24-hour, because a planner reads better without am/pm noise. */
export function timeLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

/** The hour of day, 0–23, in that timezone. */
export function localHour(date: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    hour12: false,
  }).format(date)
  return Number(hour) % 24
}

export function greeting(date: Date, timeZone: string): string {
  const hour = localHour(date, timeZone)
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** True when the instant falls on today's date in that timezone. */
export function isToday(date: Date, timeZone: string): boolean {
  return localDateKey(date, timeZone) === localDateKey(new Date(), timeZone)
}

/** "34m", "1h 20m", "2h" — durations as a person would say them. */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest}m`
  if (rest === 0) return `${hours}h`
  return `${hours}h ${rest}m`
}

/** "mm:ss" for a running timer. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const mm = Math.floor(seconds / 60)
  const ss = seconds % 60
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}
