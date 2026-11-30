import { useCallback, useEffect, useState } from 'react'
import type { Note } from '../types'
import { askToConfirm, currentFolder, saveFolder, type HomeFolder } from '../home/folder'
import { openStore } from '../home/store'
import { Home, isDeleted, isHomeFile, markDeleted } from '@grail/core'

// Opens the notes folder and keeps the note list in memory.
export function useHome() {
  const [home, setHome] = useState<Home | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const opened = new Home(await openStore(currentFolder()))
        const loaded = await opened.loadNotes()
        if (cancelled) return
        setHome(opened)
        setNotes(loaded)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const saveNote = useCallback(
    async (note: Note) => {
      if (!home) return note
      const saved = await home.saveNote(note)
      setNotes((prev) =>
        prev.some((n) => n.id === saved.id)
          ? prev.map((n) => (n.id === saved.id ? saved : n))
          : [saved, ...prev],
      )
      return saved
    },
    [home],
  )

  const createNote = useCallback(
    async (type: Note['type'], body = '') => {
      if (!home) throw new Error('home not ready')
      return saveNote(home.newNote(type, body))
    },
    [home, saveNote],
  )

  /** Delete = move to #deleted: the note stays in its file, hidden until a search asks for #deleted.
   *  A note already in #deleted is deleted for good (its file and pictures go). */
  const deleteNote = useCallback(
    async (id: string) => {
      if (!home) return
      const note = notes.find((n) => n.id === id)
      if (note && !isDeleted(note)) {
        await saveNote(markDeleted(note))
        return
      }
      if (note) await home.deleteNote(note)
      setNotes((prev) => prev.filter((n) => n.id !== id))
    },
    [home, notes, saveNote],
  )

  // Switching homes reloads the webview so every store re-reads from the new folder. bringNotes copies
  // the current home's files across first (files the new folder already has are kept).
  const setFolder = useCallback(
    async (c: HomeFolder, opts: { bringNotes?: boolean; first?: boolean } = {}) => {
      if (opts.bringNotes && home) {
        const to = await openStore(c)
        const have = new Set(await to.list())
        for (const n of (await home.store.list()).filter(isHomeFile)) {
          if (!have.has(n)) await to.write(n, await home.store.read(n))
        }
      }
      saveFolder(c)
      askToConfirm(!!opts.first)
      location.reload()
    },
    [home],
  )

  return { home, notes, loading, error, saveNote, createNote, deleteNote, setFolder }
}
