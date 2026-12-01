// Dates as the app shows them. `now` is a parameter so the tests don't depend on the clock.

import { differenceInCalendarDays, format, isSameDay, isSameMonth, isSameYear } from 'date-fns'

/** The notes list's section titles: Today, Yesterday, This week, This month, or the month. */
export function dateGroup(time: number, now = new Date()): string {
  const date = new Date(time)
  if (isSameDay(date, now)) return 'Today'
  const days = differenceInCalendarDays(now, date)
  if (days === 1) return 'Yesterday'
  if (days < 7) return 'This week'
  if (isSameMonth(date, now)) return 'This month'
  return format(date, isSameYear(date, now) ? 'MMMM' : 'MMMM yyyy')
}

/** In the notes list: the time for today's notes, otherwise the date. */
export function shortDate(time: number, now = new Date()): string {
  const date = new Date(time)
  if (isSameDay(date, now)) return format(date, 'HH:mm')
  return format(date, isSameYear(date, now) ? 'd MMM' : 'd MMM yyyy')
}

/** The date in Read's margin: "3 Nov", with the year for dates older than about ten months. */
export function marginDate(time: number, now = Date.now()): string {
  return format(time, time < now - 300 * 86_400_000 ? 'd MMM yyyy' : 'd MMM')
}
