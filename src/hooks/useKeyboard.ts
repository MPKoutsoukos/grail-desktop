import { useEffect } from 'react'
import type { Section } from '../components/Sidebar'
import type { NoteType } from '../types'
import { useLatest } from './useLatest'

export interface KeyboardActions {
  /** Esc: close whatever is on top. Returns false when there was nothing to close. */
  back: () => boolean
  newNote: (type: NoteType) => void
  openSettings: () => void
  showTab: (tab: Section) => void
  shortcutsOpen: boolean
  setShortcutsOpen: (open: boolean) => void
}

const TAB_KEYS = { '1': 'browse', '2': 'review', '3': 'categories' } as const

/** The app-wide keyboard shortcuts (press ? in the app for the list). */
export function useKeyboard(actions: KeyboardActions) {
  const latest = useLatest(actions)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const actions = latest.current
      const mod = e.ctrlKey || e.metaKey
      const target = e.target as HTMLElement | null
      const typing =
        !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      const handled = () => e.preventDefault()

      if (e.key === 'Escape') {
        if (e.defaultPrevented) return
        if (actions.shortcutsOpen) {
          actions.setShortcutsOpen(false)
          handled()
        } else if (actions.back()) {
          handled()
        }
      } else if (mod && e.key.toLowerCase() === 'n') {
        handled()
        actions.newNote('text')
      } else if (mod && e.key === ',') {
        handled()
        actions.openSettings()
      } else if (mod && !e.shiftKey && e.key in TAB_KEYS) {
        // Ctrl+1/2/3 switch tabs from anywhere; an open note closes (and saves).
        handled()
        actions.showTab(TAB_KEYS[e.key as keyof typeof TAB_KEYS])
      } else if ((mod && e.key.toLowerCase() === 'f') || (!typing && !mod && e.key === '/')) {
        handled()
        actions.showTab('browse')
        // Wait for the notes list to render before focusing its search field.
        setTimeout(() => document.querySelector<HTMLInputElement>('[data-search]')?.focus(), 60)
      } else if (!typing && !mod && e.key === '?') {
        handled()
        actions.setShortcutsOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [latest])
}
