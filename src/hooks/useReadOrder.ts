// The order of each Read notebook, kept in grail-review.json (shared with the phone). The rules are
// in @grail/core (readOrder.ts); this hook keeps the file in state.

import { useCallback } from 'react'
import type { Note } from '../types'
import {
  EMPTY_READ_ORDER,
  SIDECARS,
  moveInRead,
  orderedIds,
  parseReadOrders,
  putBackInRead,
  takeOutOfRead,
  type Home,
  type ReadOrder,
  type ReadOrders,
} from '@grail/core'
import { useSidecar } from './useSidecar'

export function useReadOrder(home: Home | null) {
  const [orders, setOrders] = useSidecar<ReadOrders>(home, SIDECARS.review, {}, parseReadOrders)

  const update = useCallback(
    (key: string, change: (state: ReadOrder) => ReadOrder) => {
      setOrders((all) => ({ ...all, [key]: change(all[key] ?? EMPTY_READ_ORDER) }))
    },
    [setOrders],
  )

  /** One notebook's Read ('' is the main notebook): its notes in order, and the actions that change it. */
  const view = useCallback(
    (key: string, eligible: Note[]) => {
      const state = orders[key] ?? EMPTY_READ_ORDER
      const removed = new Set(state.removed)
      const byId = new Map(eligible.map((note) => [note.id, note]))
      return {
        notes: orderedIds(eligible, state).map((id) => byId.get(id)!),
        removedNotes: eligible.filter((note) => removed.has(note.id)),
        removedIds: removed,
        move: (id: string, direction: -1 | 1) =>
          update(key, (current) => moveInRead(eligible, current, id, direction)),
        remove: (id: string) => update(key, (current) => takeOutOfRead(current, id)),
        restore: (id: string) => update(key, (current) => putBackInRead(current, id)),
        clearRemoved: () => update(key, (current) => ({ ...current, removed: [] })),
      }
    },
    [orders, update],
  )

  return { view }
}
