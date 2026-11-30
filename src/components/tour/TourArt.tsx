// The animated illustrations on the tour pages. Each one is a small mock-up of the real screen.

import type { ReactNode } from 'react'
import { Icon } from '../../ui/icons'
import { fadeIn, useReveal } from './useReveal'

function TourFrame({ children }: { children: ReactNode }) {
  return (
    <div className="card relative flex min-h-[250px] flex-col justify-center gap-2.5 overflow-hidden p-5">
      {children}
    </div>
  )
}

const SAMPLE = 'The bus idea: a map of every stop, drawn from memory. #book'

/** The current date and time, formatted like a new note's title. */
function nowTitle() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

/** Page 1: a new note being typed. */
export function WriteArt() {
  const typed = SAMPLE.slice(0, useReveal(SAMPLE.length, 45, 400))
  const tagStart = typed.indexOf('#book')
  return (
    <TourFrame>
      <div className="flex items-center justify-between">
        <span className="font-serif text-xl text-paper">{nowTitle()}</span>
        <span className="flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-[#fffaf2]">
          <Icon.check size={13} /> Save
        </span>
      </div>
      <span className="flex w-fit items-center gap-1.5 rounded-full bg-ink px-2.5 py-0.5 text-[11px] text-paper-dimmer">
        <Icon.read size={11} className="text-accent-light" /> Gathered into Read
      </span>
      <p className="min-h-[84px] font-serif text-lg leading-relaxed text-paper">
        {tagStart >= 0 ? (
          <>
            {typed.slice(0, tagStart)}
            <span className="text-accent-light">{typed.slice(tagStart)}</span>
          </>
        ) : (
          typed
        )}
        <span className="animate-pulse text-accent-light">▍</span>
      </p>
    </TourFrame>
  )
}

const FRAGMENTS = [
  { day: '3 Nov', text: 'Saw a fox on the platform at six, unhurried, like it had a ticket.' },
  { day: '', text: 'The bus idea: a map of every stop, drawn from memory.' },
  { day: '12 Nov', text: 'Maybe the map is the book. Each stop, one chapter.' },
]

/** Page 2: notes from different days shown one after another in Read. */
export function ReadArt() {
  const shown = useReveal(FRAGMENTS.length, 650)
  return (
    <TourFrame>
      <span className="eyebrow">Read</span>
      {FRAGMENTS.map((fragment, i) => (
        <div key={fragment.text} className={`flex gap-3 ${fadeIn(i < shown)}`}>
          <span className="w-12 shrink-0 pt-1 text-[11px] text-accent-light">{fragment.day}</span>
          <p className="font-serif text-[16px] leading-relaxed text-paper">{fragment.text}</p>
        </div>
      ))}
    </TourFrame>
  )
}

const MENU_ROWS = ['Saw a fox on the platform at six.', 'A map of every stop.', 'Each stop, one chapter.']

/** Page 3: right-clicking a fragment in Read and moving it up with the menu, on a loop. */
export function MenuArt() {
  // 0: nothing open · 1: menu open on the middle row · 2: "Move up" highlighted · 3: row moved up
  const stage = useReveal(3, 1300, 500, true)
  const menuOpen = stage === 1 || stage === 2
  const order = stage >= 3 ? [1, 0, 2] : [0, 1, 2]
  const item = 'flex items-center gap-2 rounded-lg px-2 py-1.5'
  return (
    <TourFrame>
      {order.map((row) => (
        <div
          key={row}
          className={`rounded-2xl px-3 py-2.5 font-serif text-[15px] text-paper transition-colors duration-300 ${row === 1 && menuOpen ? 'bg-accent/15' : 'bg-ink'}`}
        >
          {MENU_ROWS[row]}
        </div>
      ))}
      <div
        className={`absolute right-5 top-16 w-52 rounded-xl border border-ink-surface2 bg-ink-surface p-1.5 text-[13px] shadow-lift transition-all duration-300 ${menuOpen ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'}`}
      >
        <div className={`${item} text-paper-dim`}>
          <Icon.pen size={14} /> Edit
        </div>
        <div className={`${item} ${stage === 2 ? 'bg-ink-surface2 text-paper' : 'text-paper-dim'}`}>
          <Icon.chevronUp size={14} /> Move up
        </div>
        <div className={`${item} text-paper-dim`}>
          <Icon.chevronDown size={14} /> Move down
        </div>
        <div className={`${item} text-paper-dim`}>
          <Icon.close size={14} /> Take out of the read
        </div>
        <div className={`${item} text-red-400`}>
          <Icon.trash size={14} /> Delete
        </div>
      </div>
    </TourFrame>
  )
}

const TAGGED = [
  { text: 'A map of every stop', tagged: true },
  { text: 'Call the bike shop', tagged: false },
  { text: 'Each stop, one chapter', tagged: true },
  { text: 'Tulips before the frost', tagged: false },
]

/** Page 4: the notes with #book get highlighted, then a #book notebook appears. */
export function TagArt() {
  const stage = useReveal(2, 900, 600)
  const highlighted = stage >= 1
  return (
    <TourFrame>
      {TAGGED.map((note) => (
        <div
          key={note.text}
          className={`flex items-center justify-between rounded-xl border-[1.5px] bg-ink px-3 py-2 text-sm text-paper transition-all duration-500
          ${highlighted && note.tagged ? 'border-accent-light' : 'border-transparent'} ${highlighted && !note.tagged ? 'opacity-40' : ''}`}
        >
          {note.text}
          {note.tagged && <span className="text-xs text-accent-light">#book</span>}
        </div>
      ))}
      <span
        className={`mx-auto mt-1 flex items-center gap-1.5 rounded-full bg-accent/20 px-3 py-1 text-[13px] font-medium text-accent-light ${fadeIn(stage >= 2)}`}
      >
        <Icon.hash size={14} /> book · 2 notes · its own read
      </span>
    </TourFrame>
  )
}

const FILES = [
  { name: '1763460120000.md', icon: Icon.read },
  { name: '1763461980000.md', icon: Icon.read },
  { name: '1763461980000-mf2k.png', icon: Icon.image },
  { name: 'grail-settings.json', icon: Icon.settings },
]

/** Page 5: the files grail writes into the home folder. */
export function FilesArt() {
  const shown = useReveal(FILES.length, 420)
  return (
    <TourFrame>
      <span className="mb-1 flex items-center gap-2.5 text-[15px] font-medium text-paper">
        <Icon.folder size={20} className="text-accent-light" /> Documents\grail
      </span>
      {FILES.map((file, i) => (
        <span
          key={file.name}
          className={`flex items-center gap-2.5 pl-3 font-mono text-[12.5px] text-paper-dim ${fadeIn(i < shown)}`}
        >
          <file.icon size={15} className="text-paper-dimmer" /> {file.name}
        </span>
      ))}
    </TourFrame>
  )
}
