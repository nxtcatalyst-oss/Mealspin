export const COOLDOWN_OPTIONS = [7, 14, 21, 28, 42]

/** "No repeats for 3 weeks" style wording for a cooldown in days. */
export function cooldownLabel(days: number): string {
  if (days % 7 === 0) {
    const weeks = days / 7
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`
  }
  return `${days} ${days === 1 ? 'day' : 'days'}`
}
