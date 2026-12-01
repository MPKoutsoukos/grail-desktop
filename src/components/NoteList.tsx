import { formatDistanceToNowStrict } from 'date-fns'
import type { ReactNode } from 'react'
import type { Note } from '../types'
import { useImage } from '../hooks/useImage'
import { excerpt, noteKind } from '@grail/core'

function Thumb({ note }: { note: Note }) {
  const src = useImage(note.drawingPath ?? note.mediaPath)
  if (!src) return null
  return (
    <img src={src} alt="" className="h-10 w-10 shrink-0 border border-ink-surface2 bg-ink object-cover" />
  )
}

/** A list of notes (on the Tags page): first line, then when and tags, dimmed. */
export function NoteList({
  notes,
  onOpen,
  removedIds,
  empty,
}: {
  notes: Note[]
  onOpen: (note: Note) => void
  removedIds?: Set<string>
  empty?: ReactNode
}) {
  if (notes.length === 0) return <>{empty}</>
  return (
    <ul>
      {notes.map((note) => {
        const kind = noteKind(note)
        const heading = kind === 'dated' ? excerpt(note.body, 80) || note.title : note.title || 'Untitled'
        const details = [
          formatDistanceToNowStrict(note.updated, { addSuffix: true }),
          kind === 'tagPage' ? 'tag page' : kind === 'loose' ? 'loose' : null,
          removedIds?.has(note.id) ? 'out of Read' : null,
        ].filter(Boolean)
        return (
          <li key={note.id}>
            <button
              onClick={() => onOpen(note)}
              className="flex w-full items-center gap-3 border-b border-dashed border-ink-surface2 px-2 py-2 text-left transition-colors hover:bg-ink-surface"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-paper">{heading}</span>
                <span className="mt-0.5 block truncate text-xs text-paper-dimmer">
                  {details.join(' · ')}
                  {note.tags.length > 0 && (
                    <span className="text-accent-light">
                      {'  '}
                      {note.tags
                        .slice(0, 4)
                        .map((tag) => `#${tag}`)
                        .join(' ')}
                    </span>
                  )}
                </span>
              </span>
              <Thumb note={note} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
