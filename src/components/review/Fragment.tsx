import { useRef, type ReactNode } from 'react'
import type { Note } from '../../types'
import { useImage } from '../../hooks/useImage'
import { Markdown } from '../Markdown'
import { Icon } from '../../ui/icons'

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
      className={`group relative scroll-mt-24 rounded-2xl border-l-2 transition-colors
        ${highlighted ? 'border-accent-light' : 'border-transparent'} ${card ? 'card p-5' : '-mx-4 px-4 py-1'}`}
    >
      <div
        className={`absolute -top-4 right-2 z-10 flex gap-0.5 rounded-xl border border-ink-surface2 bg-ink-surface p-1 shadow-lift transition-opacity
        ${highlighted ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'}`}
      >
        <ToolButton label="Edit" keys="E or double-click" onClick={() => actions.onEdit(note.id)}>
          <Icon.pen size={16} />
        </ToolButton>
        <ToolButton label="Move up" keys="Alt+↑" onClick={() => actions.onMove(note.id, -1)}>
          <Icon.chevronUp size={16} />
        </ToolButton>
        <ToolButton label="Move down" keys="Alt+↓" onClick={() => actions.onMove(note.id, 1)}>
          <Icon.chevronDown size={16} />
        </ToolButton>
        <ToolButton label="Take out of the read" keys="X" onClick={() => actions.onRemove(note.id)}>
          <Icon.close size={16} />
        </ToolButton>
        {actions.onDelete && (
          <ToolButton
            label="Delete (to #deleted)"
            keys="Delete"
            danger
            onClick={() => actions.onDelete?.(note.id)}
          >
            <Icon.trash size={16} />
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
      className={`grid h-8 w-8 place-items-center rounded-lg text-paper-dim transition-colors hover:bg-ink-surface2 ${danger ? 'hover:text-red-400' : 'hover:text-paper'}`}
    >
      {children}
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
          <img src={src} alt="" className="my-2 w-full rounded-2xl border border-ink-surface2" />
        ) : (
          <div className="my-2 h-40 rounded-2xl bg-ink-surface" />
        ))}
      {note.body && <Markdown>{note.body}</Markdown>}
    </>
  )
}
