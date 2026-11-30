// The four Read layouts (Settings → Reading). Each one decides where dates and tag headings go;
// the fragments themselves come from `renderFragment`.

import { Fragment as KeyedFragment, type ReactNode } from 'react'
import { format } from 'date-fns'
import type { Note, ReviewTemplate } from '../../types'
import { Icon } from '../../ui/icons'

type RenderFragment = (note: Note, options?: { card?: boolean }) => ReactNode

const newDay = (notes: Note[], i: number, day: (note: Note) => string) =>
  i === 0 || day(notes[i]) !== day(notes[i - 1])

export function ReviewLayout({
  template,
  notes,
  renderFragment,
}: {
  template: ReviewTemplate
  notes: Note[]
  renderFragment: RenderFragment
}) {
  switch (template) {
    case 'cards':
      return (
        <div className="space-y-4">
          {notes.map((note) => (
            <KeyedFragment key={note.id}>{renderFragment(note, { card: true })}</KeyedFragment>
          ))}
        </div>
      )
    case 'timeline':
      return <Timeline notes={notes} renderFragment={renderFragment} />
    case 'codex':
      return <Codex notes={notes} renderFragment={renderFragment} />
    default:
      return <Manuscript notes={notes} renderFragment={renderFragment} />
  }
}

/** Fragments in a column with a vertical line, and a full date heading on each new day. */
function Timeline({ notes, renderFragment }: { notes: Note[]; renderFragment: RenderFragment }) {
  const day = (note: Note) => format(note.created, 'EEEE, d MMMM yyyy')
  return (
    <div className="relative space-y-6 border-l border-ink-surface2 pl-5">
      {notes.map((note, i) => (
        <KeyedFragment key={note.id}>
          {newDay(notes, i, day) && (
            <p className="eyebrow relative -ml-5 pl-5 pt-2 text-accent-light">
              <span className="absolute -left-[5px] top-[13px] h-2.5 w-2.5 rounded-full bg-accent-light" />
              {day(note)}
            </p>
          )}
          {renderFragment(note)}
        </KeyedFragment>
      ))}
    </div>
  )
}

/** Fragments grouped under their first tag. */
function Codex({ notes, renderFragment }: { notes: Note[]; renderFragment: RenderFragment }) {
  const groups = new Map<string, Note[]>()
  for (const note of notes) {
    const tag = note.tags[0] ?? 'untagged'
    groups.set(tag, [...(groups.get(tag) ?? []), note])
  }
  return (
    <div className="space-y-10">
      {[...groups].map(([tag, tagged]) => (
        <section key={tag}>
          <h2 className="mb-4 flex items-center gap-3 font-serif text-2xl text-accent-light">
            <Icon.hash size={20} />
            {tag}
            <span className="h-px flex-1 bg-ink-surface2" />
          </h2>
          <div className="space-y-5">
            {tagged.map((note) => (
              <KeyedFragment key={note.id}>{renderFragment(note)}</KeyedFragment>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/** "3 Nov", with the year for dates older than about ten months. */
const marginDate = (time: number) =>
  format(time, time < Date.now() - 300 * 86_400_000 ? 'd MMM yyyy' : 'd MMM')

/**
 * The default: fragments one after another like continuous text, with a small date when the day
 * changes (in the left margin on wide windows), the same as on the phone.
 */
function Manuscript({ notes, renderFragment }: { notes: Note[]; renderFragment: RenderFragment }) {
  const day = (note: Note) => format(note.created, 'd MMM yyyy')
  return (
    <div className="space-y-4">
      {notes.map((note, i) => (
        <div key={note.id} className="relative">
          {newDay(notes, i, day) && (
            <p
              aria-hidden
              className="mb-1 select-none text-[11px] tracking-wide text-accent-light/80 xl:absolute xl:-left-32 xl:top-2 xl:mb-0 xl:w-24 xl:text-right"
            >
              {marginDate(note.created)}
            </p>
          )}
          {renderFragment(note)}
        </div>
      ))}
    </div>
  )
}
