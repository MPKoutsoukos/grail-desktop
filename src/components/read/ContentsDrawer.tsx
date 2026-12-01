import type { ReactNode } from 'react'
import type { Note } from '../../types'
import { Icon } from '../../ui/icons'
import { chapterLabel } from './chapterLabel'

/** Side drawer in Read: the fragments in order, loose notes, and what has been set aside. */
export function ContentsDrawer({
  notes,
  loose,
  removed,
  onClose,
  onJump,
  onOpen,
  onRestore,
  onClearRemoved,
}: {
  notes: Note[]
  loose: Note[]
  removed: Note[]
  onClose: () => void
  onJump: (id: string) => void
  onOpen: (id: string) => void
  onRestore: (id: string) => void
  onClearRemoved: () => void
}) {
  const item = 'w-full rounded-xl px-2 py-2 text-left text-sm hover:bg-ink-surface2 hover:text-paper'
  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/55 animate-fade" onClick={onClose}>
      <aside
        className="h-full w-80 max-w-[86%] overflow-y-auto bg-ink-surface p-4 animate-slide-in"
        style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="eyebrow mb-2">Contents · {notes.length}</p>
        <ol className="mb-6 space-y-0.5">
          {notes.map((note, i) => (
            <li key={note.id}>
              <button onClick={() => onJump(note.id)} className={`${item} flex gap-3 text-paper-dim`}>
                <span className="w-5 shrink-0 text-right font-mono text-xs leading-5 text-paper-dimmer">
                  {i + 1}
                </span>
                <span className="truncate">{chapterLabel(note)}</span>
              </button>
            </li>
          ))}
        </ol>

        {loose.length > 0 && (
          <DrawerSection title={`Loose notes · ${loose.length}`}>
            {loose.map((note) => (
              <li key={note.id}>
                <button onClick={() => onOpen(note.id)} className={`${item} truncate text-paper-dim`}>
                  {note.title || 'Untitled'}
                </button>
              </li>
            ))}
          </DrawerSection>
        )}

        {removed.length > 0 && (
          <DrawerSection
            title={`Set aside · ${removed.length}`}
            action={
              <button
                onClick={onClearRemoved}
                className="normal-case tracking-normal text-paper-dimmer hover:text-paper"
              >
                Forget all
              </button>
            }
          >
            {removed.map((note) => (
              <li key={note.id}>
                <button
                  onClick={() => onRestore(note.id)}
                  className={`${item} flex items-center gap-2 text-paper-dimmer`}
                >
                  <Icon.restore size={15} className="shrink-0" />
                  <span className="truncate">{chapterLabel(note)}</span>
                </button>
              </li>
            ))}
          </DrawerSection>
        )}
      </aside>
    </div>
  )
}

function DrawerSection({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <p className="eyebrow mb-2 flex items-center justify-between">
        {title}
        {action}
      </p>
      <ul className="mb-6 space-y-0.5">{children}</ul>
    </>
  )
}
