// First run starts here: a welcome page, then a five-page tour, then the folder choice (FolderPicker).
// Settings can open the tour again on its own.

import { useEffect, useState } from 'react'
import { Wordmark } from '../ui/icons'
import { FilesArt, MenuArt, ReadArt, TagArt, WriteArt } from './tour/TourArt'
import { fadeIn, useReveal } from './tour/useReveal'

const TOUR = [
  {
    title: 'Write it down',
    line: 'Click New note (or press Ctrl+N) and write. Every note is dated, so it needs no title and no place. Save keeps it and closes the note (it also saves as you type).',
    Art: WriteArt,
  },
  {
    title: 'Read it back',
    line: 'Read stitches your dated notes into one text, oldest first.',
    Art: ReadArt,
  },
  {
    title: 'Shape the read',
    line: 'Right-click a fragment (or press and hold) to edit it, move it, take it out of the read or delete it. Deleted notes wait in #deleted: search it to find them.',
    Art: MenuArt,
  },
  {
    title: 'Tag to gather',
    line: 'Write #book in any note. Each tag becomes its own notebook with its own read.',
    Art: TagArt,
  },
  {
    title: 'Plain files, yours',
    line: 'Every note is a markdown file in a folder you choose. Next: which one.',
    Art: FilesArt,
  },
]

const WELCOME = -1
const LAST_PAGE = TOUR.length - 1

/** With `welcome`, starts on the welcome page (first run); otherwise on the first tour page (from Settings). */
export function Tour({
  onDone,
  welcome,
  closeLabel = 'Skip',
  doneLabel = 'Choose a folder',
}: {
  onDone: () => void
  welcome?: boolean
  closeLabel?: string
  doneLabel?: string
}) {
  const firstPage = welcome ? WELCOME : 0
  const [page, setPage] = useState(firstPage)

  // Arrow keys and Enter page through the tour.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (page === WELCOME) return // the welcome page's buttons handle Enter themselves
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        if (page === LAST_PAGE) onDone()
        else setPage(page + 1)
      }
      if (e.key === 'ArrowLeft' && page > firstPage) setPage(page - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [page, firstPage, onDone])

  if (page === WELCOME) return <WelcomePage onTour={() => setPage(0)} onSkip={onDone} />

  const { title, line, Art } = TOUR[page]
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink px-6 py-8 text-paper">
      <div className="flex w-full max-w-md flex-col">
        <div className="mb-8 flex items-center justify-between">
          <Wordmark size={30} className="text-accent-light" />
          <button onClick={onDone} className="tap text-sm text-paper-dimmer hover:text-paper">
            {closeLabel}
          </button>
        </div>
        <div key={page} className="view-enter">
          <Art />
          <h1 className="mb-2 mt-7 font-serif text-4xl">{title}</h1>
          <p className="min-h-[78px] text-[16px] leading-relaxed text-paper-dim">{line}</p>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {TOUR.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === page ? 'w-5 bg-accent-light' : 'w-1.5 bg-ink-surface2'}`}
            />
          ))}
        </div>
        <div className="mt-6 flex gap-2">
          {page > firstPage && (
            <button onClick={() => setPage(page - 1)} className="btn-quiet flex-1">
              Back
            </button>
          )}
          <button
            onClick={() => (page === LAST_PAGE ? onDone() : setPage(page + 1))}
            className="btn-primary flex-[2]"
          >
            {page === LAST_PAGE ? doneLabel : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}

const POINTS = ['One place for every idea', 'Catch it the moment it arrives', 'Read it back as one story']

/** The first screen on first run: what grail is, then the tour or straight to the folder choice. */
function WelcomePage({ onTour, onSkip }: { onTour: () => void; onSkip: () => void }) {
  // The parts fade in one after another: wordmark and title, intro, each point, then the buttons.
  const shown = useReveal(POINTS.length + 2, 220, 150)
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink px-6 py-8 text-paper">
      <div className="w-full max-w-md">
        <div className={fadeIn(shown >= 1)}>
          <Wordmark size={64} className="text-accent-light" />
        </div>
        <h1 className={`mt-5 font-serif text-5xl leading-tight ${fadeIn(shown >= 1)}`}>
          Welcome to your grail diary.
        </h1>
        <p className={`mt-3 text-[16px] leading-relaxed text-paper-dim ${fadeIn(shown >= 2)}`}>
          A notebook for catching every idea, and reading them back until the good ones add up.
        </p>
        <div className="mt-8 space-y-3">
          {POINTS.map((point, i) => (
            <div key={point} className={`flex items-center gap-3 ${fadeIn(shown >= i + 3)}`}>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent/20 font-mono text-xs text-accent-light">
                {i + 1}
              </span>
              <span className="text-[15px] font-medium text-paper">{point}</span>
            </div>
          ))}
        </div>
        <div className={`mt-10 space-y-2 ${fadeIn(shown >= POINTS.length + 2)}`}>
          <button onClick={onTour} className="btn-primary w-full" autoFocus>
            Show me around
          </button>
          <button onClick={onSkip} className="btn-quiet w-full">
            Skip the tour
          </button>
          <p className="pt-2 text-center text-xs text-paper-dimmer">
            Free and open source. No account, no ads, no tracking.
          </p>
        </div>
      </div>
    </div>
  )
}
