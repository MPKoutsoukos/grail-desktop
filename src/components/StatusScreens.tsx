import { useState } from 'react'
import { format } from 'date-fns'
import { excerpt } from '@grail/core'
import { pickEcho } from '../notes/echo'
import { Icon, Wordmark } from '../ui/icons'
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
    <div className="grid min-h-[100dvh] place-items-center bg-ink p-8 text-center">
      <div>
        <Icon.alert size={28} className="mx-auto mb-3 text-red-400" />
        <p className="mb-1 font-serif text-xl text-paper">Couldn’t open your home folder</p>
        <p className="mb-5 text-sm text-paper-dimmer">{message}</p>
        <button className="btn-quiet" onClick={onChooseAnother}>
          Choose another folder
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
    <div className="grid min-h-[100dvh] place-items-center px-10">
      <div className="w-full max-w-md text-center">
        {echo && (
          <div className="mb-8 text-left">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-accent-light">
              <Icon.sparkle size={12} /> An echo from {format(echo.created, 'd MMMM yyyy')}
              <button
                onClick={() => setShuffle((n) => n + 1)}
                title="Another echo"
                className="ml-auto rounded p-1 text-paper-dimmer hover:bg-ink-surface hover:text-paper"
              >
                <Icon.shuffle size={13} />
              </button>
            </p>
            <button
              onClick={() => onOpen(echo)}
              className="reading block w-full rounded-lg p-3 text-left text-[18px] italic leading-relaxed text-paper-dim hover:bg-ink-surface"
            >
              “{excerpt(echo.body, 260)}”
            </button>
          </div>
        )}
        <p className="text-[13px] text-paper-dimmer">
          Pick a note on the left, or{' '}
          <button onClick={onNew} className="text-accent-light hover:underline">
            write a new one
          </button>{' '}
          (Ctrl+N).
        </p>
      </div>
    </div>
  )
}
