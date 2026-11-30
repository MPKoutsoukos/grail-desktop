import { useEffect } from 'react'
import type { Note } from '../types'
import { useLatest } from './useLatest'

export interface ReviewKeyboard {
  notes: Note[]
  /** The fragment picked with the keyboard (or by clicking); the action keys work on it. */
  focusedId: string | null
  setFocusedId: (id: string | null) => void
  /** True while a sheet or the contents drawer is open: keys are ignored then. */
  paused: boolean
  onEdit: (id: string) => void
  onMove: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  onDelete: (id: string) => void
  onContents: () => void
}

/**
 * Read's keyboard shortcuts:
 *   J / K (or ↓ / ↑ once a fragment is picked)  next / previous fragment
 *   Enter or E   edit         Alt+↑ / Alt+↓   move up / down
 *   X            take out     Delete          delete (asks first)
 *   C            contents     Esc             let go of the fragment
 */
export function useReviewKeyboard(options: ReviewKeyboard) {
  const latest = useLatest(options)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing || e.ctrlKey || e.metaKey) return
      const { notes, focusedId, setFocusedId, paused, ...actions } = latest.current
      if (paused || !notes.length) return

      const index = focusedId ? notes.findIndex((note) => note.id === focusedId) : -1
      const focusAt = (i: number) => {
        const note = notes[Math.max(0, Math.min(notes.length - 1, i))]
        setFocusedId(note.id)
        document.getElementById(`ch-${note.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
      const key = e.key.toLowerCase()
      const handled = () => e.preventDefault()

      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        if (focusedId) {
          handled()
          actions.onMove(focusedId, e.key === 'ArrowUp' ? -1 : 1)
        }
      } else if (key === 'j' || (focusedId && e.key === 'ArrowDown')) {
        handled()
        focusAt(index + 1)
      } else if (key === 'k' || (focusedId && e.key === 'ArrowUp')) {
        handled()
        focusAt(index < 0 ? 0 : index - 1)
      } else if (key === 'c') {
        handled()
        actions.onContents()
      } else if (!focusedId) {
        return
      } else if (e.key === 'Enter' || key === 'e') {
        handled()
        actions.onEdit(focusedId)
      } else if (key === 'x') {
        handled()
        actions.onRemove(focusedId)
        setFocusedId(notes[index + 1]?.id ?? notes[index - 1]?.id ?? null)
      } else if (e.key === 'Delete') {
        handled()
        actions.onDelete(focusedId)
      } else if (e.key === 'Escape') {
        handled()
        setFocusedId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [latest])
}
