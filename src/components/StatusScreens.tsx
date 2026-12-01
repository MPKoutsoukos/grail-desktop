import { useState } from 'react'
import { format } from 'date-fns'
import { excerpt, pickEcho } from '@grail/core'
import { Wordmark } from '../ui/icons'
import type { Note } from '../types'

export function Splash() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink">
      <Wordmark size={44} className="breathe text-accent-light" />
    </div>
  )
}

export function FolderError({ message, onChooseAnother }: { message: string; onChooseAnother: () => void }) {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink p-8">
      <div className="max-w-md">
        <p className="mb-1 text-sm font-bold text-warn">! couldn’t open your home folder</p>
        <p className="mb-5 pl-[2ch] text-sm text-paper-dimmer">{message}</p>
        <button className="btn-quiet" onClick={onChooseAnother}>
          choose another folder
        </button>
      </div>
    </div>
  )
}

/** The right-hand pane when no note is open: an echo, and how to start. */
export function NothingOpen({
  notes,
  echoes,
  onOpen,
  onNew,
}: {
  notes: Note[]
  echoes: boolean
  onOpen: (note: Note) => void
  onNew: () => void
}) {
  const [shuffle, setShuffle] = useState(0)
  const echo = echoes ? pickEcho(notes, shuffle) : null
  return (
    <div className="grid min-h-[calc(100dvh-var(--status-height))] place-items-center px-10">
      <div className="w-full max-w-md">
        {echo && (
          <div className="mb-8">
            <p className="mb-2 flex items-center text-xs text-accent-light">
              echo from {format(echo.created, 'd MMMM yyyy')}
              <button
                onClick={() => setShuffle((n) => n + 1)}
                title="Another echo"
                className="ml-auto text-paper-dimmer hover:text-paper"
              >
                [another]
              </button>
            </p>
            <button
              onClick={() => onOpen(echo)}
              className="reading block w-full border-l-2 border-accent py-1 pl-4 text-left text-[15px] leading-relaxed text-paper-dim hover:bg-ink-surface"
            >
              {excerpt(echo.body, 260)}
            </button>
          </div>
        )}
        <p className="text-[13px] text-paper-dimmer">
          # pick a note on the left, or{' '}
          <button onClick={onNew} className="text-link underline">
            write a new one
          </button>{' '}
          (Ctrl+N).
        </p>
      </div>
    </div>
  )
}
