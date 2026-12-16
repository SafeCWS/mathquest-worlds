// One answer to "which day is it?": the calendar day on this device. Never the UTC day, which
// turns over at 6 or 7 pm Central and split one evening of play into two days.

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Whole calendar days from `key` to today: 0 today, 1 yesterday, -1 tomorrow. NaN if not a date. */
function daysSince(key: string | null, now: Date): number {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN
  // Both keys read as UTC midnights, so a 23 h or 25 h day still counts as exactly 1.
  return (Date.parse(dayKey(now)) - Date.parse(key)) / 86_400_000
}

/**
 * When a saved day was. One day AHEAD counts as today: earlier builds saved the UTC day, which is
 * already tomorrow in the evening. Further ahead means the device clock was wrong, so it is
 * 'other', like a missed day, and counting starts again from today.
 */
export function whenWas(key: string | null, now: Date = new Date()): 'today' | 'yesterday' | 'other' {
  const n = daysSince(key, now)
  if (n === 0 || n === -1) return 'today'
  return n === 1 ? 'yesterday' : 'other'
}
