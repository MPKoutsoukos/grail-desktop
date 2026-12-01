// The animated illustrations on the tour pages. Each one is a small mock-up of the real screen, in a
// bordered block like the terminal snippets on grailnotebook.com.

import type { ReactNode } from 'react'
import { fadeIn, useReveal } from './useReveal'

function TourFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[250px] flex-col justify-center gap-2 overflow-hidden border border-ink-surface2 bg-ink-surface p-5 text-sm">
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
        <span className="font-bold text-accent-light">{nowTitle()}</span>
        <span className="bg-accent px-2 py-0.5 text-xs font-bold text-on-accent">save</span>
      </div>
      <span className="text-xs text-paper-dimmer"># gathered into Read</span>
      <p className="min-h-[84px] leading-relaxed text-paper">
        {tagStart >= 0 ? (
          <>
            {typed.slice(0, tagStart)}
            <span className="text-accent-light">{typed.slice(tagStart)}</span>
          </>
        ) : (
          typed
        )}
        <span className="text-accent">▍</span>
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
      <span className="eyebrow">read</span>
      {FRAGMENTS.map((fragment, i) => (
        <div key={fragment.text} className={`flex gap-3 ${fadeIn(i < shown)}`}>
          <span className="w-14 shrink-0 text-xs leading-6 text-accent-light">{fragment.day}</span>
          <p className="leading-relaxed text-paper">{fragment.text}</p>
        </div>
      ))}
    </TourFrame>
  )
}

const MENU_ROWS = ['Saw a fox on the platform at six.', 'A map of every stop.', 'Each stop, one chapter.']
const MENU_ITEMS = ['edit', 'move up', 'move down', 'take out of the read', 'delete']

/** Page 3: right-clicking a fragment in Read and moving it up with the menu, on a loop. */
export function MenuArt() {
  // 0: nothing open · 1: menu open on the middle row · 2: "move up" highlighted · 3: row moved up
  const stage = useReveal(3, 1300, 500, true)
  const menuOpen = stage === 1 || stage === 2
  const order = stage >= 3 ? [1, 0, 2] : [0, 1, 2]
  return (
    <TourFrame>
      {order.map((row) => (
        <div
          key={row}
          className={`border-l-2 px-3 py-2 text-paper transition-colors duration-300 ${row === 1 && menuOpen ? 'border-accent bg-ink' : 'border-transparent'}`}
        >
          {MENU_ROWS[row]}
        </div>
      ))}
      <div
        className={`absolute right-5 top-16 w-52 border border-ink-surface2 bg-ink p-1 text-[13px] transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        {MENU_ITEMS.map((item) => (
          <div
            key={item}
            className={`px-2 py-1 ${item === 'move up' && stage === 2 ? 'bg-ink-surface2 text-paper' : item === 'delete' ? 'text-warn' : 'text-paper-dim'}`}
          >
            {item}
          </div>
        ))}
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
          className={`flex items-center justify-between border px-3 py-1.5 text-paper transition-all duration-500
          ${highlighted && note.tagged ? 'border-accent-light' : 'border-ink-surface2'} ${highlighted && !note.tagged ? 'opacity-40' : ''}`}
        >
          {note.text}
          {note.tagged && <span className="text-xs text-accent-light">#book</span>}
        </div>
      ))}
      <span className={`mt-1 text-accent-light ${fadeIn(stage >= 2)}`}>#book · 2 notes · its own read</span>
    </TourFrame>
  )
}

const FILES = ['1763460120000.md', '1763461980000.md', '1763461980000-mf2k.png', 'grail-settings.json']

/** Page 5: the files grail writes into the home folder, as `ls` would list them. */
export function FilesArt() {
  const shown = useReveal(FILES.length, 420)
  return (
    <TourFrame>
      <span className="text-paper">
        <span className="text-accent">$ </span>ls ~/Documents/grail
      </span>
      {FILES.map((file, i) => (
        <span key={file} className={`text-paper-dim ${fadeIn(i < shown)}`}>
          {file}
        </span>
      ))}
    </TourFrame>
  )
}
