import { differenceInCalendarDays } from 'date-fns'
import { isDeleted, noteKind, type Note } from '@grail/core'

/**
 * The "echo": a dated note at least a week old, shown when no note is open. Notes written on the
 * same day of the month as today come first. The pick only changes once a day; `shuffle` picks another.
 */
export function pickEcho(notes: Note[], shuffle: number): Note | null {
  const now = new Date()
  const older = notes.filter(
    (note) =>
      noteKind(note) === 'timeline' &&
      !isDeleted(note) &&
      note.body.trim() &&
      differenceInCalendarDays(now, note.created) >= 7,
  )
  if (!older.length) return null
  const sameDay = older.filter((note) => new Date(note.created).getDate() === now.getDate())
  const pool = sameDay.length ? sameDay : older
  return pool[(Math.floor(Date.now() / 86_400_000) + shuffle) % pool.length]
}
