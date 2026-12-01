// The tmux-style status line along the bottom, as on grailnotebook.com:
//   [grail] 1:notes* 2:read 3:tags                       ~/Documents/grail  ?:keys  14:05

import { useEffect, useState } from 'react'
import type { Section } from './Sidebar'

const WINDOWS: { key: Section; label: string }[] = [
  { key: 'browse', label: 'notes' },
  { key: 'read', label: 'read' },
  { key: 'tags', label: 'tags' },
]

function useClock() {
  const format = () => {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  }
  const [time, setTime] = useState(format)
  useEffect(() => {
    const timer = setInterval(() => setTime(format()), 15_000)
    return () => clearInterval(timer)
  }, [])
  return time
}

export function StatusBar({
  section,
  onSection,
  folder,
  onShortcuts,
}: {
  /** null while something else (settings, a tag's Read) is on screen. */
  section: Section | null
  onSection: (section: Section) => void
  folder: string
  onShortcuts: () => void
}) {
  const time = useClock()
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 flex select-none items-stretch whitespace-nowrap bg-accent text-[13px] text-on-accent"
      style={{ height: 'var(--status-height)' }}
    >
      <span className="flex items-center bg-ink/20 px-3 font-bold">[grail]</span>
      {WINDOWS.map(({ key, label }, i) => {
        const current = section === key
        return (
          <button
            key={key}
            onClick={() => onSection(key)}
            title={`Ctrl+${i + 1}`}
            className={`px-2.5 ${current ? 'bg-ink text-accent' : 'hover:bg-ink/15'}`}
          >
            {i + 1}:{label}
            {current ? '*' : ' '}
          </button>
        )
      })}
      <span className="ml-auto flex items-center gap-4 px-3">
        <span className="max-w-[24rem] truncate" title={folder}>
          {folder}
        </span>
        <button onClick={onShortcuts} className="hover:underline">
          ?:keys
        </button>
        <span>{time}</span>
      </span>
    </nav>
  )
}
