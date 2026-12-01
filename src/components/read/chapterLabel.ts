import { format } from 'date-fns'
import { excerpt } from '@grail/core'
import type { Note } from '../../types'

/** A short label for a fragment in the contents list: its first words, else its title or date. */
export const chapterLabel = (note: Note) =>
  excerpt(note.body, 48) || note.title.trim() || format(note.created, 'd MMM HH:mm')
