// The Read layouts offered in Settings → Read layout. They only change how Read shows the notes, not
// which notes it shows; the layouts themselves are in components/read/ReadContent.tsx.

export type ReadLayout = 'manuscript' | 'timeline' | 'codex' | 'cards'

export const READ_LAYOUTS: { id: ReadLayout; name: string; hint: string }[] = [
  { id: 'manuscript', name: 'manuscript', hint: 'one continuous text' },
  { id: 'timeline', name: 'timeline', hint: 'a date over each day' },
  { id: 'codex', name: 'codex', hint: 'grouped by tag' },
  { id: 'cards', name: 'cards', hint: 'a box around each note' },
]

export const DEFAULT_READ_LAYOUT: ReadLayout = 'manuscript'
