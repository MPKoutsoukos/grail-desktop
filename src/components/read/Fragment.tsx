import { useRef, type ReactNode } from 'react'
import type { Note } from '../../types'
import { useImage } from '../../hooks/useImage'
import { Markdown } from '../Markdown'

export interface FragmentActions {
  onEdit: (id: string) => void
  onMove: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  onDelete?: (id: string) => void
  onFocus: (id: string) => void
  /** Right-click. */
  onMenu: (note: Note) => void
  /** Press and hold on a touch screen. */
  onHold: (id: string) => void
}

/** One fragment in Read. Hovering it, or picking it with the keyboard, shows its toolbar. */
export function Fragment({
  note,
  position,
  total,
  highlighted,
  card,
  actions,
}: {
  note: Note
  position: number
  total: number
  highlighted: boolean
  card?: boolean
  actions: FragmentActions
}) {
  // Press and hold opens the menu on touch screens only: with a mouse it would fight text selection.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startHold = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch') return
    holdTimer.current = setTimeout(() => actions.onHold(note.id), 450)
  }
  const cancelHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current)
    holdTimer.current = null
  }

  return (
    <section
      id={`ch-${note.id}`}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerMove={cancelHold}
      onContextMenu={(e) => {
        e.preventDefault()
        actions.onMenu(note)
      }}
      onDoubleClick={() => actions.onEdit(note.id)}
      onClick={() => actions.onFocus(note.id)}
      className={`group relative scroll-mt-24 border-l-2 transition-colors
        ${highlighted ? 'border-accent' : 'border-transparent'} ${card ? 'card p-5' : '-mx-4 px-4 py-1'}`}
    >
      <div
        className={`absolute -top-4 right-2 z-10 flex border border-ink-surface2 bg-ink-surface px-1 transition-opacity
        ${highlighted ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'}`}
      >
        <ToolButton label="Edit" keys="E or double-click" onClick={() => actions.onEdit(note.id)}>
          edit
        </ToolButton>
        <ToolButton label="Move up" keys="Alt+↑" onClick={() => actions.onMove(note.id, -1)}>
          up
        </ToolButton>
        <ToolButton label="Move down" keys="Alt+↓" onClick={() => actions.onMove(note.id, 1)}>
          down
        </ToolButton>
        <ToolButton label="Take out of the read" keys="X" onClick={() => actions.onRemove(note.id)}>
          out
        </ToolButton>
        {actions.onDelete && (
          <ToolButton
            label="Delete (to #deleted)"
            keys="Delete"
            danger
            onClick={() => actions.onDelete?.(note.id)}
          >
            del
          </ToolButton>
        )}
        <span className="sr-only">
          {position + 1} of {total}
        </span>
      </div>
      <FragmentContent note={note} />
    </section>
  )
}

function ToolButton({
  label,
  keys,
  onClick,
  danger,
  children,
}: {
  label: string
  keys: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      title={`${label} (${keys})`}
      aria-label={label}
      className={`px-1.5 py-1 text-xs text-paper-dim transition-colors ${danger ? 'hover:text-warn' : 'hover:text-paper'}`}
    >
      [{children}]
    </button>
  )
}

function FragmentContent({ note }: { note: Note }) {
  const src = useImage(note.drawingPath ?? note.mediaPath)
  const hasPicture = note.type === 'drawing' || note.type === 'media'
  return (
    <>
      {hasPicture &&
        (src ? (
          <img src={src} alt="" className="my-2 w-full border border-ink-surface2" />
        ) : (
          <div className="my-2 h-40 bg-ink-surface" />
        ))}
      {note.body && <Markdown>{note.body}</Markdown>}
    </>
  )
}
