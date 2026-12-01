import { useEffect, useRef, useState } from 'react'
import { collectTags } from '@grail/core'
import type { Note, NoteType } from '../types'
import type { SavedView } from '../types'
import { Wordmark } from '../ui/icons'
import { ENV } from '../env'
import { contextMenu } from '../native/menu'

export type Section = 'browse' | 'read' | 'tags'

const NEW: { type: NoteType; label: string }[] = [
  { type: 'text', label: 'note' },
  { type: 'drawing', label: 'drawing' },
  { type: 'media', label: 'image' },
]

const row = (selected: boolean) =>
  `flex w-full items-center gap-2 px-2 py-1 text-left text-[13px] transition-colors ${selected ? 'bg-ink-surface2 text-paper' : 'text-paper-dim hover:bg-ink-surface2/60 hover:text-paper'}`

// The left column: the wordmark, + new note, saved views, your tags, and settings. Notes / Read / Tags
// are in the status bar at the bottom (StatusBar.tsx).
export function Sidebar({
  section,
  onSection,
  notes,
  views,
  search,
  onSearch,
  onReadTag,
  onNew,
  onSettings,
  settingsOn,
}: {
  section: Section
  onSection: (section: Section) => void
  notes: Note[]
  views: SavedView[]
  search: string
  onSearch: (query: string) => void
  onReadTag: (tag: string) => void
  onNew: (type: NoteType) => void
  onSettings: () => void
  settingsOn: boolean
}) {
  const tags = collectTags(notes).filter((tag) => tag.name !== 'deleted')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('mousedown', close)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('mousedown', close)
      window.removeEventListener('keydown', escape)
    }
  }, [menuOpen])

  const showTag = (tag: string) => {
    onSection('browse')
    onSearch(`#${tag}`)
  }

  return (
    <aside
      className="fixed left-0 top-0 z-20 flex w-56 select-none flex-col border-r border-ink-surface2 bg-ink"
      style={{ bottom: 'var(--status-height)' }}
    >
      <div className="flex items-baseline gap-2 px-4 pb-3 pt-4">
        <Wordmark size={30} className="text-accent-light" />
        {ENV !== 'prod' && <span className="text-xs text-accent">[{ENV}]</span>}
      </div>

      <div ref={menuRef} className="relative mx-3 mb-4 flex">
        <button
          onClick={() => onNew('text')}
          title="New note (Ctrl+N)"
          className="flex-1 bg-accent px-3 py-1.5 text-left text-[13px] font-bold text-on-accent hover:brightness-110"
        >
          + new note
        </button>
        <button
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="New…"
          aria-expanded={menuOpen}
          className="border-l border-ink/30 bg-accent px-2 text-[13px] font-bold text-on-accent hover:brightness-110"
        >
          v
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute left-0 right-0 top-full z-30 mt-1 border border-ink-surface2 bg-ink-surface p-1"
          >
            {NEW.map((option) => (
              <button
                key={option.type}
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  onNew(option.type)
                }}
                className={row(false)}
              >
                <span className="text-accent">&gt;</span> {option.label}
                {option.type === 'text' && (
                  <span className="ml-auto text-[11px] text-paper-dimmer">Ctrl+N</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {views.length > 0 && (
          <>
            <p className="eyebrow px-2 pb-1 text-[13px]">views</p>
            {views.map((view) => (
              <button
                key={view.id}
                onClick={() => {
                  onSection('browse')
                  onSearch(view.query)
                }}
                title={view.query}
                className={row(section === 'browse' && search === view.query)}
              >
                <span className="truncate">{view.name}</span>
              </button>
            ))}
            <div className="h-4" />
          </>
        )}
        {tags.length > 0 && <p className="eyebrow px-2 pb-1 text-[13px]">tags</p>}
        {tags.map((tag) => (
          <div key={tag.name} className="group relative">
            <button
              onClick={() => showTag(tag.name)}
              onContextMenu={(e) => {
                e.preventDefault()
                void contextMenu([
                  { label: `Show #${tag.name}`, action: () => showTag(tag.name) },
                  { label: `Read #${tag.name}`, action: () => onReadTag(tag.name) },
                ])
              }}
              className={row(section === 'browse' && search === `#${tag.name}`)}
            >
              <span className="flex-1 truncate text-accent-light">#{tag.name}</span>
              <span className="text-[11px] text-paper-dimmer group-hover:opacity-0">{tag.count}</span>
            </button>
            <button
              onClick={() => onReadTag(tag.name)}
              title={`Read #${tag.name}`}
              className="absolute right-1 top-1/2 hidden -translate-y-1/2 px-1 text-[11px] text-paper-dimmer hover:text-paper group-hover:block"
            >
              [read]
            </button>
          </div>
        ))}
      </div>

      <div className="border-t border-ink-surface2 px-4 py-2">
        <button
          onClick={onSettings}
          title="Settings (Ctrl+,)"
          className={`text-[13px] ${settingsOn ? 'text-paper' : 'text-paper-dim hover:text-paper'}`}
        >
          [settings]
        </button>
      </div>
    </aside>
  )
}
