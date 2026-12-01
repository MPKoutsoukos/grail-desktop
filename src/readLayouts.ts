// The Read layouts offered in Settings → Reading. They only change how Read shows the notes, not
// which notes it shows; the layouts themselves are in components/read/ReadContent.tsx.

export type ReadLayout = 'manuscript' | 'timeline' | 'codex' | 'cards'

export const READ_LAYOUTS: { id: ReadLayout; name: string; hint: string }[] = [
  { id: 'manuscript', name: 'Manuscript', hint: 'continuous prose' },
  { id: 'timeline', name: 'Timeline', hint: 'date markers' },
  { id: 'codex', name: 'Codex', hint: 'grouped by category' },
  { id: 'cards', name: 'Cards', hint: 'boxed sections' },
]

export const DEFAULT_READ_LAYOUT: ReadLayout = 'manuscript'
