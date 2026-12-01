import { DEFAULT_THEME, type Theme } from '../theme/themes'
import { DEFAULT_READ_LAYOUT, type ReadLayout } from '../readLayouts'
export type { Theme } from '../theme/themes'
export type { ReadLayout } from '../readLayouts'

// The note model is shared with the Android app (@grail/core).
export type { Note, NoteType } from '@grail/core'

// A saved search, shown in the sidebar (query syntax: packages/core/src/filter.ts in the grail repo).
export interface SavedView {
  id: string
  name: string
  query: string
  created: number
}

export interface Cover {
  enabled: boolean
  title: string
  subtitle: string
  image?: string
}

// Off by default; turned on in Settings.
export const DEFAULT_COVER: Cover = { enabled: false, title: 'grail', subtitle: '' }

export type ReadingFont = 'serif' | 'sans' | 'mono'

// The settings file is shared with the Android app. Fields only the phone uses (such as haptics) are
// not listed here, but they're kept when the file is saved (see useSettings).
export interface Settings {
  theme: Theme
  cover: Cover
  reviewTemplate: ReadLayout
  readingFont: ReadingFont
  /** Resurface an older fragment at the top of Browse. */
  echoes: boolean
  /** true: fetch link previews automatically; false: ask each time. */
  linkPreviews: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  theme: DEFAULT_THEME,
  cover: DEFAULT_COVER,
  reviewTemplate: DEFAULT_READ_LAYOUT,
  readingFont: 'serif',
  echoes: true,
  linkPreviews: false,
}
