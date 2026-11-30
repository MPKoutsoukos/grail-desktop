// Read: one notebook's fragments in order, in the layout chosen in Settings. Each fragment has a hover
// toolbar, a right-click menu and keyboard shortcuts (see useReviewKeyboard).

import { useState } from 'react'
import type { Note, ReviewTemplate } from '../types'
import { Empty, TopBar } from '../ui/primitives'
import { Icon } from '../ui/icons'
import { contextMenu, type MenuEntry } from '../native/menu'
import { useReviewKeyboard } from '../hooks/useReviewKeyboard'
import { useScrollProgress } from '../hooks/useScrollProgress'
import { Fragment, type FragmentActions } from './review/Fragment'
import { ReviewLayout } from './review/ReviewLayout'
import { ContentsDrawer } from './review/ContentsDrawer'
import { FragmentSheet } from './review/FragmentSheet'

interface Props {
  compiled: Note[]
  loose?: Note[]
  removedNotes: Note[]
  title?: string
  template: ReviewTemplate
  header?: React.ReactNode
  onEdit: (id: string) => void
  onMove: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  /** Delete: to #deleted (hidden until a search asks for #deleted). */
  onDelete?: (id: string) => void
  onMakeLoose?: (id: string) => void
  onRestore: (id: string) => void
  onClearRemoved: () => void
  onExit?: () => void
}

export function ReviewView(props: Props) {
  const { compiled, loose = [], removedNotes, title = 'Read', template, header, onExit } = props
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [contentsOpen, setContentsOpen] = useState(false)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const progress = useScrollProgress()

  const askDelete = (id: string) => {
    const message =
      'Delete this fragment? It moves to #deleted: hidden everywhere, but search #deleted to find it again.'
    if (props.onDelete && confirm(message)) props.onDelete(id)
  }
  const jumpTo = (id: string) => {
    setContentsOpen(false)
    requestAnimationFrame(() =>
      document.getElementById(`ch-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
  }

  useReviewKeyboard({
    notes: compiled,
    focusedId,
    setFocusedId,
    paused: !!sheetId || contentsOpen,
    onEdit: props.onEdit,
    onMove: props.onMove,
    onRemove: props.onRemove,
    onDelete: askDelete,
    onContents: () => setContentsOpen(true),
  })

  // Right-click uses the system's context menu; the web build has none, so it falls back to the sheet.
  const openMenu = (note: Note) => {
    const index = compiled.indexOf(note)
    const entries: MenuEntry[] = [
      { label: 'Edit', action: () => props.onEdit(note.id) },
      'separator',
      { label: 'Move up', action: () => props.onMove(note.id, -1), enabled: index > 0 },
      { label: 'Move down', action: () => props.onMove(note.id, 1), enabled: index < compiled.length - 1 },
      'separator',
      { label: 'Take out of the read', action: () => props.onRemove(note.id) },
    ]
    const { onMakeLoose, onDelete } = props
    if (onMakeLoose) entries.push({ label: 'Make it a loose note', action: () => onMakeLoose(note.id) })
    if (onDelete) entries.push('separator', { label: 'Delete', action: () => askDelete(note.id) })
    setFocusedId(note.id)
    void contextMenu(entries).then((shown) => {
      if (!shown) setSheetId(note.id)
    })
  }

  const fragmentActions: FragmentActions = {
    onEdit: props.onEdit,
    onMove: props.onMove,
    onRemove: props.onRemove,
    onDelete: props.onDelete ? askDelete : undefined,
    onFocus: setFocusedId,
    onMenu: openMenu,
    onHold: setSheetId,
  }
  const renderFragment = (note: Note, options?: { card?: boolean }) => (
    <Fragment
      note={note}
      position={compiled.indexOf(note)}
      total={compiled.length}
      highlighted={focusedId === note.id || sheetId === note.id}
      card={options?.card}
      actions={fragmentActions}
    />
  )

  const sheetNote = compiled.find((note) => note.id === sheetId)
  const sheetIndex = sheetNote ? compiled.indexOf(sheetNote) : -1
  // Run a sheet action on the note it was opened for, then close the sheet.
  const fromSheet = (action: (id: string) => void) => () => {
    if (sheetId) action(sheetId)
    setSheetId(null)
  }

  return (
    <div className="page pb-36 view-enter">
      <TopBar
        title={title}
        sub={`${compiled.length} ${compiled.length === 1 ? 'fragment' : 'fragments'}`}
        onBack={onExit}
      >
        {(compiled.length > 0 || loose.length > 0 || removedNotes.length > 0) && (
          <button onClick={() => setContentsOpen(true)} aria-label="Contents" className="icon-btn">
            <Icon.chapters />
          </button>
        )}
        {header}
      </TopBar>
      {/* Reading progress: a thin line under the top bar. */}
      <div
        className="fixed z-10 h-0.5 bg-accent-light/80 transition-[width]"
        style={{
          top: 'calc(var(--safe-top) + 3.6rem)',
          left: 'var(--content-left, 0px)',
          width: `calc((100% - var(--content-left, 0px)) * ${progress})`,
        }}
      />

      {compiled.length === 0 ? (
        <Empty icon={<Icon.read />} title="Nothing to read yet">
          Fragments that keep their date-and-time title show up here, one after another.
        </Empty>
      ) : (
        <article className="reading pb-10 text-[19px]">
          <ReviewLayout template={template} notes={compiled} renderFragment={renderFragment} />
        </article>
      )}

      {contentsOpen && (
        <ContentsDrawer
          notes={compiled}
          loose={loose}
          removed={removedNotes}
          onClose={() => setContentsOpen(false)}
          onJump={jumpTo}
          onOpen={(id) => {
            setContentsOpen(false)
            props.onEdit(id)
          }}
          onRestore={props.onRestore}
          onClearRemoved={props.onClearRemoved}
        />
      )}

      <FragmentSheet
        key={sheetId ?? 'none'}
        note={sheetNote}
        atTop={sheetIndex === 0}
        atBottom={sheetIndex === compiled.length - 1}
        onClose={() => setSheetId(null)}
        onEdit={fromSheet(props.onEdit)}
        onUp={fromSheet((id) => props.onMove(id, -1))}
        onDown={fromSheet((id) => props.onMove(id, 1))}
        onRemove={fromSheet(props.onRemove)}
        onDelete={props.onDelete ? fromSheet(askDelete) : undefined}
        onMakeLoose={props.onMakeLoose ? fromSheet(props.onMakeLoose) : undefined}
      />
    </div>
  )
}
