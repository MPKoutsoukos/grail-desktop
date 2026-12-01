import { useMemo, useState } from 'react'
import type { Note, SavedView } from '../types'
import { taggedNotes, collectTags } from '@grail/core'
import { isQueryActive, matchesQuery, matchesText, queryTags, toggleQueryTag } from '@grail/core'
import { NoteList } from './NoteList'
import { Empty, SearchField, TopBar } from '../ui/primitives'
import { Icon } from '../ui/icons'

export function TagsView({
  notes,
  views,
  onOpen,
  onSaveView,
  onDeleteView,
  onRead,
  header,
}: {
  notes: Note[]
  views: SavedView[]
  onOpen: (note: Note) => void
  onSaveView: (name: string, query: string) => void
  onDeleteView: (id: string) => void
  onRead: (tag: string) => void
  header: React.ReactNode
}) {
  const [query, setQuery] = useState('')
  const [activeView, setActiveView] = useState<string | null>(null)
  const [naming, setNaming] = useState(false)
  const [draft, setDraft] = useState('')
  const [openTag, setOpenTag] = useState<string | null>(null) // a tag's page
  const [tagSearch, setTagSearch] = useState('') // search on a tag's page

  const tags = useMemo(() => collectTags(notes), [notes])
  const searching = isQueryActive(query)
  const selectedTags = useMemo(() => queryTags(query), [query])
  const matching = useMemo(() => notes.filter((note) => matchesQuery(note, query)), [notes, query])
  const maxCount = Math.max(1, ...tags.map((tag) => tag.count))

  const changeQuery = (next: string) => {
    setQuery(next)
    setActiveView(null)
  }
  const reset = () => {
    setQuery('')
    setActiveView(null)
    setNaming(false)
  }
  const save = () => {
    if (!draft.trim()) return
    onSaveView(draft, query)
    setNaming(false)
    setDraft('')
  }

  if (openTag) {
    const tagged = taggedNotes(notes, openTag)
    const shown = tagged.filter((note) => matchesText(note, tagSearch))
    return (
      <div className="page pb-36 view-enter">
        <TopBar
          title={`#${openTag}`}
          sub={`${tagged.length} ${tagged.length === 1 ? 'note' : 'notes'}`}
          onBack={() => {
            setOpenTag(null)
            setTagSearch('')
          }}
        >
          {tagged.length > 0 && (
            <button
              onClick={() => onRead(openTag)}
              className="btn-quiet h-10 min-h-0 rounded-full px-4 text-accent-light"
            >
              <Icon.read size={18} /> Read
            </button>
          )}
        </TopBar>
        <div className="mb-4">
          <SearchField value={tagSearch} onChange={setTagSearch} placeholder={`Search #${openTag}`} />
        </div>
        <NoteList
          notes={shown}
          onOpen={onOpen}
          empty={
            <Empty icon={<Icon.hash />} title={tagged.length ? 'Nothing matches' : 'Nothing tagged yet'}>
              {tagged.length ? (
                'Try another word.'
              ) : (
                <>
                  Write <span className="font-mono text-accent-light">#{openTag}</span> in any note.
                </>
              )}
            </Empty>
          }
        />
      </div>
    )
  }

  return (
    <div className="page pb-36 view-enter">
      <TopBar title="Tags" sub={`${tags.length} in use`}>
        {header}
      </TopBar>

      {views.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {views.map((view) => {
            const selected = activeView === view.id
            const select = () => {
              setQuery(view.query)
              setActiveView(view.id)
            }
            return (
              <span
                key={view.id}
                className={`chip pr-1.5 ${selected ? 'bg-accent text-[#fffaf2] hover:bg-accent' : ''}`}
              >
                <button onClick={selected ? reset : select} className="max-w-[11rem] truncate">
                  {view.name}
                </button>
                <button
                  onClick={() => {
                    onDeleteView(view.id)
                    if (selected) reset()
                  }}
                  aria-label={`Delete ${view.name}`}
                  className="rounded-full p-0.5 opacity-60 hover:opacity-100"
                >
                  <Icon.close size={13} />
                </button>
              </span>
            )
          })}
        </div>
      )}

      <div className="mb-3">
        <SearchField
          value={query}
          onChange={changeQuery}
          placeholder="#npcs #active -#draft  OR  words"
          mono
        />
      </div>

      {searching ? (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {tags.map(({ name, count }) => {
              const included = selectedTags.include.has(name)
              const excluded = selectedTags.exclude.has(name)
              return (
                <button
                  key={name}
                  onClick={() => changeQuery(toggleQueryTag(query, name))}
                  className={`chip font-mono ${included ? 'bg-accent text-[#fffaf2] hover:bg-accent' : excluded ? 'bg-red-900/30 text-red-300 line-through' : ''}`}
                >
                  #{name}
                  <span className="opacity-60">{count}</span>
                </button>
              )
            })}
          </div>
          <div className="mb-4 flex items-center gap-3 px-1 text-xs">
            <span className="text-paper-dimmer">
              {matching.length} of {notes.length}
            </span>
            <button onClick={reset} className="text-paper-dimmer hover:text-paper">
              Clear
            </button>
            {!naming && activeView === null && (
              <button onClick={() => setNaming(true)} className="text-accent-light hover:text-paper">
                Save as view
              </button>
            )}
            {naming && (
              <span className="flex items-center gap-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') save()
                    if (e.key === 'Escape') setNaming(false)
                  }}
                  placeholder="View name"
                  className="field w-36 py-1.5"
                />
                <button onClick={save} className="text-accent-light">
                  Save
                </button>
              </span>
            )}
          </div>
          <NoteList
            notes={matching}
            onOpen={onOpen}
            empty={<Empty icon={<Icon.search />} title="No matches" />}
          />
        </>
      ) : tags.length === 0 ? (
        <Empty icon={<Icon.hash />} title="No tags yet">
          Write <span className="font-mono text-accent-light">#places</span> anywhere in a note, or title an
          empty note
          <span className="font-mono text-accent-light"> #places</span> to give the tag its own page.
        </Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {tags.map(({ name, count }) => (
            <li key={name}>
              <button
                onClick={() => {
                  setOpenTag(name)
                  setTagSearch('')
                }}
                className="relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-ink-surface px-4 py-3.5 text-left transition hover:bg-ink-surface2/70"
              >
                <span
                  className="absolute inset-y-0 left-0 bg-accent/10"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
                <Icon.hash size={18} className="relative text-accent-light" />
                <span className="relative min-w-0 flex-1 truncate text-[15px] text-paper">{name}</span>
                <span className="relative font-mono text-xs text-paper-dimmer">{count}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
