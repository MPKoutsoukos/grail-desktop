// The order of each Read notebook, and which notes were taken out of it, kept in grail-review.json
// (shared with the phone). Key '' is the main notebook; any other key is a tag's notebook.

import { useCallback } from 'react'
import type { Note } from '../types'
import type { Home } from '@grail/core'
import { SIDECARS } from '@grail/core'
import { useSidecar } from './useSidecar'

interface ReadOrder {
  order: string[]
  removed: string[]
}
type ReadOrders = Record<string, ReadOrder>

const EMPTY: ReadOrder = { order: [], removed: [] }

// Older files held one order for the main notebook only.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untrusted JSON from disk
function normalize(parsed: any): ReadOrders {
  if (parsed && (Array.isArray(parsed.order) || Array.isArray(parsed.removed))) {
    return { '': { order: parsed.order ?? [], removed: parsed.removed ?? [] } }
  }
  return parsed && typeof parsed === 'object' ? parsed : {}
}

/**
 * The Read order: ids in the saved order first, then any notes that aren't in it yet, oldest first.
 * Removed notes and ids of notes that no longer exist are left out.
 */
function orderedIds(eligible: Note[], state: ReadOrder): string[] {
  const exists = new Set(eligible.map((note) => note.id))
  const removed = new Set(state.removed)
  const ids = [...new Set(state.order)].filter((id) => exists.has(id) && !removed.has(id))
  const ordered = new Set(ids)
  const unordered = eligible
    .filter((note) => !ordered.has(note.id) && !removed.has(note.id))
    .sort((a, b) => a.created - b.created)
  return [...ids, ...unordered.map((note) => note.id)]
}

export function useReadOrder(home: Home | null) {
  const [orders, setOrders] = useSidecar<ReadOrders>(home, SIDECARS.review, {}, normalize)

  const update = useCallback(
    (key: string, change: (state: ReadOrder) => ReadOrder) => {
      setOrders((all) => ({ ...all, [key]: change(all[key] ?? EMPTY) }))
    },
    [setOrders],
  )

  /** One notebook's Read: its notes in order, and the actions that change the order. */
  const view = useCallback(
    (key: string, eligible: Note[]) => {
      const state = orders[key] ?? EMPTY
      const removed = new Set(state.removed)
      const byId = new Map(eligible.map((note) => [note.id, note]))
      return {
        notes: orderedIds(eligible, state).map((id) => byId.get(id)!),
        removedNotes: eligible.filter((note) => removed.has(note.id)),
        removedIds: removed,
        /** Swap a note with its neighbour above (-1) or below (1). */
        move: (id: string, direction: -1 | 1) =>
          update(key, (current) => {
            const ids = orderedIds(eligible, current)
            const from = ids.indexOf(id)
            const to = from + direction
            if (from < 0 || to < 0 || to >= ids.length) return current
            ;[ids[from], ids[to]] = [ids[to], ids[from]]
            return { ...current, order: ids }
          }),
        remove: (id: string) =>
          update(key, (current) => ({ ...current, removed: [...new Set([...current.removed, id])] })),
        restore: (id: string) =>
          update(key, (current) => ({
            ...current,
            removed: current.removed.filter((other) => other !== id),
          })),
        clearRemoved: () => update(key, (current) => ({ ...current, removed: [] })),
      }
    },
    [orders, update],
  )

  return { view }
}
