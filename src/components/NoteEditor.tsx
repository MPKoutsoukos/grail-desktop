import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Note } from '../types'
import { tagPageName, isDeleted, noteKind } from '@grail/core'
import { useImage } from '../hooks/useImage'
import { pickImages } from '../native/pick'
import { useLatest } from '../hooks/useLatest'
import { Markdown } from './Markdown'
import { TextButton, TopBar } from '../ui/primitives'

/** Says where the note shows up: as a tag's page, in Read, or only in Notes. */
function KindBadge({ note }: { note: Note }) {
  const kind = noteKind(note)
  let text = 'loose note, kept out of Read'
  if (kind === 'tagPage') text = `the page for #${tagPageName(note)}`
  else if (kind === 'dated') text = 'gathered into Read'
  return <span className="text-xs text-paper-dimmer"># {text}</span>
}

// Each toolbar button shows the markdown it types.
const TOOLS = [
  { label: '**', t: 'Bold' },
  { label: '*', t: 'Italic' },
  { label: '##', t: 'Heading' },
  { label: '-', t: 'List' },
  { label: '>', t: 'Quote' },
  { label: '`', t: 'Code' },
  { label: '[]()', t: 'Link' },
  { label: '#', t: 'Tag' },
]

type Draft = { title: string; body: string }
const same = (a: Draft, b: Draft) => a.title === b.title && a.body === b.body

export function NoteEditor({
  note,
  onSave,
  onDelete,
  onClose,
  onAttach,
  showBack = true,
}: {
  note: Note
  onSave: (note: Note) => void
  onDelete: (id: string) => void
  onClose: () => void
  onAttach: (note: Note, dataUrl: string) => Promise<void>
  /** false beside the notes list, where a back arrow has nowhere to go back to */
  showBack?: boolean
}) {
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  const [preview, setPreview] = useState(false)
  // What was last saved (or loaded), to tell whether there are unsaved changes.
  const [persisted, setPersisted] = useState<Draft>({ title: note.title, body: note.body })
  const image = useImage(note.mediaPath)

  const current = { title, body }
  const dirty = !same(current, persisted)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const pendingSel = useRef<[number, number] | null>(null)

  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [body, preview])

  useLayoutEffect(() => {
    if (pendingSel.current && bodyRef.current) {
      const [s, e] = pendingSel.current
      bodyRef.current.focus()
      bodyRef.current.setSelectionRange(s, e)
      pendingSel.current = null
    }
  }, [body])

  // Autosave a moment after the last keystroke.
  useEffect(() => {
    if (!dirty) return
    const t = setTimeout(() => {
      onSave({ ...note, title, body })
      setPersisted({ title, body })
    }, 600)
    return () => clearTimeout(t)
  }, [title, body, dirty, note, onSave])

  // Leaving (button, Esc, back) never drops the last few keystrokes.
  const latest = useLatest({ note, title, body, dirty, onSave })
  useEffect(
    () => () => {
      const l = latest.current
      if (l.dirty) l.onSave({ ...l.note, title: l.title, body: l.body })
    },
    [latest],
  )

  const close = () => onClose()
  // Ctrl+Enter or Ctrl+S: Save and close (it saves as you type; closing saves the last keystrokes).
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
        e.preventDefault()
        closeRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const remove = () => {
    const ask = isDeleted(note)
      ? 'This note is already in #deleted. Delete it for good? Its file and pictures go, and it can’t be brought back.'
      : 'Delete this note? It moves to #deleted: hidden everywhere, but search #deleted to find it again.'
    if (confirm(ask)) {
      onDelete(note.id)
      onClose()
    }
  }

  // Toolbar formatting. Each one replaces the selected text and says where the selection goes next.
  type Replacement = { text: string; selection: [number, number] }
  const replaceSelection = (replace: (start: number, end: number, selected: string) => Replacement) => {
    const textarea = bodyRef.current
    if (!textarea) return
    const { selectionStart: start, selectionEnd: end } = textarea
    const { text, selection } = replace(start, end, body.slice(start, end))
    setBody(body.slice(0, start) + text + body.slice(end))
    pendingSel.current = selection
  }
  const surround = (open: string, close = open) =>
    replaceSelection((start, end, selected) => ({
      text: open + selected + close,
      selection: [start + open.length, end + open.length],
    }))
  const prefixLine = (prefix: string) => {
    const textarea = bodyRef.current
    if (!textarea) return
    const cursor = textarea.selectionStart
    const lineStart = body.lastIndexOf('\n', cursor - 1) + 1
    setBody(body.slice(0, lineStart) + prefix + body.slice(lineStart))
    pendingSel.current = [cursor + prefix.length, cursor + prefix.length]
  }
  // [text](url) with "url" selected, ready to paste over.
  const link = () =>
    replaceSelection((start, _end, selected) => {
      const label = selected || 'text'
      return { text: `[${label}](url)`, selection: [start + label.length + 3, start + label.length + 6] }
    })

  const attach = async () => {
    const [image] = await pickImages(false)
    if (image) await onAttach({ ...note, title, body }, image.src)
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0
  const apply = (format: string) => {
    switch (format) {
      case 'Bold':
        return surround('**')
      case 'Italic':
        return surround('*')
      case 'Heading':
        return prefixLine('## ')
      case 'List':
        return prefixLine('- ')
      case 'Quote':
        return prefixLine('> ')
      case 'Code':
        return surround('`')
      case 'Link':
        return link()
      case 'Tag':
        return surround('#', '')
    }
  }

  return (
    <div className="page pb-32 view-enter">
      <TopBar
        onBack={showBack ? close : undefined}
        title={
          <span className="text-xs text-paper-dimmer">
            {dirty ? 'saving…' : 'saved'} · {words} {words === 1 ? 'word' : 'words'}
          </span>
        }
      >
        <TextButton onClick={() => setPreview((on) => !on)}>{preview ? 'edit' : 'view'}</TextButton>
        <TextButton onClick={remove} danger>
          del
        </TextButton>
        {/* The note already saves as you type; this button saves anything pending and closes it. */}
        <button
          onClick={close}
          title="Save and close (Ctrl+Enter)"
          className="btn-primary ml-2 h-8 min-h-0 px-3"
        >
          save
        </button>
      </TopBar>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Untitled"
        className="w-full bg-transparent text-lg font-bold leading-tight text-accent-light outline-none placeholder:text-paper-dimmer"
      />
      <div className="mb-5 mt-1">
        <KindBadge note={{ ...note, title, body }} />
      </div>

      {note.type === 'media' &&
        (image ? (
          <button onClick={attach} className="mb-5 block w-full" aria-label="Replace image">
            <img
              src={image}
              alt=""
              className="max-h-[60vh] w-full border border-ink-surface2 object-contain"
            />
          </button>
        ) : (
          <button
            onClick={attach}
            className="mb-5 flex h-44 w-full items-center justify-center border border-dashed border-ink-surface2 text-sm text-paper-dimmer hover:border-accent hover:text-paper"
          >
            {note.mediaPath ? 'loading…' : '[choose an image]'}
          </button>
        ))}

      {preview ? (
        <div className="reading min-h-[50vh] text-[15px]">
          {body ? <Markdown>{body}</Markdown> : <p className="text-paper-dimmer"># nothing written yet</p>}
        </div>
      ) : (
        <textarea
          ref={bodyRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return
            const key = e.key.toLowerCase()
            const tool = key === 'b' ? 'Bold' : key === 'i' ? 'Italic' : key === 'k' ? 'Link' : null
            if (tool) {
              e.preventDefault()
              apply(tool)
            }
          }}
          placeholder="Begin anywhere…"
          autoFocus={!note.body && note.type === 'text'}
          className="reading min-h-[50vh] w-full resize-none bg-transparent text-[15px] leading-[1.7] text-paper caret-accent outline-none placeholder:text-paper-dimmer"
        />
      )}

      {!preview && (
        <div
          className="fixed right-0 z-20 border-t border-ink-surface2 bg-ink"
          style={{ left: 'var(--content-left, 0px)', bottom: 'var(--status-height)' }}
        >
          <div className="page flex items-center gap-0.5 overflow-x-auto py-1.5">
            {TOOLS.map(({ label, t }) => (
              <button
                key={t}
                type="button"
                title={t}
                aria-label={t}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => apply(t)}
                className="h-9 shrink-0 px-3 text-sm font-bold text-paper-dim hover:bg-ink-surface hover:text-paper"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
