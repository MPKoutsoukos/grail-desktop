import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Note } from '../types'
import { categoryName, isDeleted, noteKind } from '@grail/core'
import { useImage } from '../hooks/useImage'
import { pickImages } from '../native/pick'
import { useLatest } from '../hooks/useLatest'
import { Markdown } from './Markdown'
import { TopBar } from '../ui/primitives'
import { Icon } from '../ui/icons'

function KindBadge({ note }: { note: Note }) {
  const kind = noteKind(note)
  const [I, text] =
    kind === 'category'
      ? [Icon.hash, `Page for #${categoryName(note)}`]
      : kind === 'timeline'
        ? [Icon.read, 'Gathered into Read']
        : [Icon.pen, 'Loose note · kept out of Read']
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-surface px-2.5 py-1 text-xs text-paper-dimmer">
      <I size={13} className="text-accent-light" />
      {text}
    </span>
  )
}

const TOOLS = [
  { I: Icon.bold, t: 'Bold' },
  { I: Icon.italic, t: 'Italic' },
  { I: Icon.heading, t: 'Heading' },
  { I: Icon.list, t: 'List' },
  { I: Icon.quote, t: 'Quote' },
  { I: Icon.code, t: 'Code' },
  { I: Icon.link, t: 'Link' },
  { I: Icon.hash, t: 'Tag' },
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
            {dirty ? 'Saving…' : 'Saved'} · {words} {words === 1 ? 'word' : 'words'}
          </span>
        }
      >
        <button
          onClick={() => setPreview((p) => !p)}
          aria-label={preview ? 'Edit' : 'Preview'}
          className={`icon-btn ${preview ? 'text-accent-light' : ''}`}
        >
          {preview ? <Icon.pen /> : <Icon.eye />}
        </button>
        <button onClick={remove} aria-label="Delete" className="icon-btn hover:text-red-400">
          <Icon.trash />
        </button>
        {/* The note already saves as you type; this button saves anything pending and closes it. */}
        <button
          onClick={close}
          title="Save and close (Ctrl+Enter)"
          className="btn-primary ml-1 h-9 gap-1.5 px-4 text-sm"
        >
          <Icon.check size={16} /> Save
        </button>
      </TopBar>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Untitled"
        className="w-full bg-transparent font-serif text-[28px] leading-tight text-paper outline-none placeholder:text-paper-dimmer"
      />
      <div className="mb-5 mt-2">
        <KindBadge note={{ ...note, title, body }} />
      </div>

      {note.type === 'media' &&
        (image ? (
          <button onClick={attach} className="mb-5 block w-full" aria-label="Replace image">
            <img
              src={image}
              alt=""
              className="max-h-[60vh] w-full rounded-2xl border border-ink-surface2 object-contain"
            />
          </button>
        ) : (
          <button
            onClick={attach}
            className="mb-5 flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-surface2 text-paper-dimmer hover:border-accent-light/60 hover:text-paper"
          >
            <Icon.imagePlus size={28} />{' '}
            <span className="text-sm">{note.mediaPath ? 'Loading…' : 'Choose an image'}</span>
          </button>
        ))}

      {preview ? (
        <div className="reading min-h-[50vh] text-[19px]">
          {body ? (
            <Markdown>{body}</Markdown>
          ) : (
            <p className="italic text-paper-dimmer">Nothing written yet.</p>
          )}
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
          className="reading min-h-[50vh] w-full resize-none bg-transparent text-[19px] leading-[1.7] text-paper outline-none placeholder:italic placeholder:text-paper-dimmer"
        />
      )}

      {!preview && (
        <div
          className="fixed bottom-0 right-0 z-20 border-t border-ink-surface2/70 bg-ink/90 backdrop-blur-md"
          style={{ left: 'var(--content-left, 0px)', paddingBottom: 'var(--safe-bottom)' }}
        >
          <div className="page flex items-center gap-0.5 overflow-x-auto py-1.5">
            {TOOLS.map(({ I, t }) => (
              <button
                key={t}
                type="button"
                title={t}
                aria-label={t}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => apply(t)}
                className="icon-btn h-10 min-h-0 w-10 min-w-0 shrink-0 rounded-xl"
              >
                <I size={19} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
