// Choosing the home folder: the default (Documents\grail) or one the user picks. On first run it
// comes after the tour; after the window reloads into the folder, FolderChosen confirms which folder
// is in use. Settings → Home folder opens the same picker.

import { useEffect, useState, type ReactNode } from 'react'
import { defaultFolder, folderPath, type HomeFolder } from '../home/folder'
import { Icon } from '../ui/icons'

const sameFolder = (a: HomeFolder, b: HomeFolder) => a.kind === b.kind && a.value === b.value

export function FolderPicker({
  initial = true,
  current,
  noteCount = 0,
  onChosen,
  onCancel,
}: {
  /** First run, as opposed to changing the folder from Settings. */
  initial?: boolean
  current?: HomeFolder
  noteCount?: number
  onChosen: (folder: HomeFolder, options: { bringNotes?: boolean; first?: boolean }) => void
  onCancel?: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [defaultChoice, setDefaultChoice] = useState<HomeFolder | null>(null)
  const [currentPath, setCurrentPath] = useState('')
  // A new folder was picked and there are notes: ask whether to copy them over.
  const [copyPrompt, setCopyPrompt] = useState<HomeFolder | null>(null)

  useEffect(() => {
    defaultFolder()
      .then(setDefaultChoice)
      .catch(() => setDefaultChoice(null))
  }, [])
  useEffect(() => {
    if (!current) return
    folderPath(current)
      .then(setCurrentPath)
      .catch(() => setCurrentPath(''))
  }, [current])

  const choose = (folder: HomeFolder) => {
    if (!initial && current && sameFolder(folder, current)) {
      onCancel?.()
    } else if (!initial && noteCount > 0) {
      setCopyPrompt(folder)
    } else {
      onChosen(folder, { first: initial })
    }
  }
  const pick = async () => {
    setBusy(true)
    setError(null)
    try {
      const { open } = await import('@tauri-apps/plugin-dialog')
      const path = await open({ directory: true, multiple: false, title: 'Choose your grail home folder' })
      if (typeof path === 'string') choose({ kind: 'tauri', value: path })
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      if (message !== 'cancelled') setError(message || 'Could not open the folder picker')
    } finally {
      setBusy(false)
    }
  }

  if (copyPrompt) {
    return (
      <CopyNotesPrompt
        folder={copyPrompt}
        noteCount={noteCount}
        onAnswer={(bringNotes) => onChosen(copyPrompt, bringNotes ? { bringNotes: true } : {})}
        onCancel={() => setCopyPrompt(null)}
      />
    )
  }

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink px-6 text-paper view-enter">
      <div className="w-full max-w-md">
        <h1 className="mb-2 font-serif text-4xl">
          {initial ? 'Where should your notes live?' : 'Home folder'}
        </h1>
        <p className="mb-7 text-sm leading-relaxed text-paper-dim">
          {initial ? (
            'grail keeps every note as a markdown file in one folder, its home. You can change it later in Settings.'
          ) : (
            <>
              Now: <span className="break-all font-mono text-paper">{currentPath}</span>
            </>
          )}
        </p>
        <div className="space-y-2.5">
          {defaultChoice && (
            <FolderOption
              icon={<Icon.check size={18} className="text-accent-light" />}
              title={initial ? 'Use the default folder' : 'The default folder'}
              highlighted={initial}
              disabled={busy}
              onClick={() => choose(defaultChoice)}
            >
              <span className="break-all font-mono text-paper">{defaultChoice.value}</span>
              <br />A “grail” folder in your Documents, created if it isn’t there yet.
            </FolderOption>
          )}
          <FolderOption
            icon={<Icon.folder size={18} className="text-paper-dim" />}
            title="Choose a folder"
            disabled={busy}
            onClick={() => void pick()}
          >
            A new folder, or one that already has your notes: grail’s from another computer or the phone, or
            markdown from another app. A folder inside OneDrive, Dropbox or Google Drive for desktop is kept
            in sync by that app.
          </FolderOption>
          {!initial && onCancel && (
            <button onClick={onCancel} className="tap w-full pt-2 text-sm text-paper-dimmer hover:text-paper">
              Cancel
            </button>
          )}
        </div>
        {busy && <Icon.spinner className="mx-auto mt-5 animate-spin text-accent-light" />}
        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      </div>
    </div>
  )
}

function FolderOption({
  icon,
  title,
  highlighted,
  disabled,
  onClick,
  children,
}: {
  icon: ReactNode
  title: string
  highlighted?: boolean
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-2xl border-2 bg-ink-surface p-4 text-left transition-colors hover:bg-ink-surface2/70 ${highlighted ? 'border-accent-light/50' : 'border-transparent'}`}
    >
      <span className="flex items-center gap-2.5 text-[15px] font-medium text-paper">
        {icon}
        {title}
      </span>
      <span className="mt-1.5 block text-[13px] leading-relaxed text-paper-dim">{children}</span>
    </button>
  )
}

function CopyNotesPrompt({
  folder,
  noteCount,
  onAnswer,
  onCancel,
}: {
  folder: HomeFolder
  noteCount: number
  onAnswer: (bringNotes: boolean) => void
  onCancel: () => void
}) {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink px-6 text-paper view-enter">
      <div className="w-full max-w-md">
        <h1 className="mb-3 font-serif text-3xl">Bring your notes along?</h1>
        <p className="mb-2 text-sm leading-relaxed text-paper-dim">
          Copy your {noteCount} {noteCount === 1 ? 'note' : 'notes'} into{' '}
          <span className="break-all font-mono text-paper">{folder.value}</span>, or start there with what it
          already has?
        </p>
        <p className="mb-7 text-xs leading-relaxed text-paper-dimmer">
          The old folder stays as it is either way. Notes, tags, Read’s order and settings belong to a folder.
        </p>
        <div className="space-y-2">
          <button onClick={() => onAnswer(true)} className="btn-primary w-full">
            Copy them
          </button>
          <button onClick={() => onAnswer(false)} className="btn-quiet w-full">
            Don’t copy
          </button>
          <button onClick={onCancel} className="tap w-full text-sm text-paper-dimmer hover:text-paper">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/** Shown after a folder is chosen: which folder it is and how many notes are in it. */
export function FolderChosen({
  folder,
  first,
  notes,
  plain,
  onDone,
  onAgain,
}: {
  folder: HomeFolder
  first: boolean
  notes: number
  /** How many of the notes are plain markdown from another app. */
  plain: number
  onDone: () => void
  onAgain: () => void
}) {
  const [path, setPath] = useState('')
  useEffect(() => {
    folderPath(folder)
      .then(setPath)
      .catch(() => setPath(folder.value ?? ''))
  }, [folder])
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink px-6 text-paper view-enter">
      <div className="w-full max-w-md">
        <h1 className="mb-6 font-serif text-4xl">Your notes are here</h1>
        <div className="card mb-4 divide-y divide-ink-surface2/70 overflow-hidden">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <Icon.folder size={20} className="mt-0.5 shrink-0 text-accent-light" />
            <span className="break-all font-mono text-[13px] leading-relaxed text-paper">{path}</span>
          </div>
          <div className="flex items-start gap-3 px-4 py-3.5">
            <Icon.read size={20} className="mt-0.5 shrink-0 text-paper-dim" />
            <span className="text-sm leading-relaxed text-paper-dim">
              {notes === 0
                ? 'Empty so far: your new notes go here.'
                : `Found ${notes} ${notes === 1 ? 'note' : 'notes'}.`}
              {plain > 0 && (
                <span className="mt-1 block text-xs text-paper-dimmer">
                  {plain === 1 ? 'One of them is' : `${plain} of them are`} plain markdown from elsewhere,
                  titled by file name. They show in Notes and under their #tags; Read gathers grail’s dated
                  notes.
                </span>
              )}
            </span>
          </div>
        </div>
        <p className="mb-7 text-xs leading-relaxed text-paper-dimmer">
          Settings → Home folder always shows where your notes are, and lets you change it.
        </p>
        <div className="space-y-2">
          <button onClick={onDone} className="btn-primary w-full" autoFocus>
            {first ? 'Start writing' : 'Done'}
          </button>
          <button onClick={onAgain} className="btn-quiet w-full">
            Choose another folder
          </button>
        </div>
      </div>
    </div>
  )
}
