/**
 * "2h ago", "Yesterday", "5 days ago" — the resolution people actually read.
 *
 * Deliberately coarse: a timestamp to the minute on a note from last month is
 * precision nobody asked for and makes the list harder to scan.
 */
export function relativeDay(iso: string): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return ''

  const minutes = Math.round((Date.now() - then) / 60_000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`

  const months = Math.round(days / 30)
  return months === 1 ? 'A month ago' : `${months} months ago`
}
