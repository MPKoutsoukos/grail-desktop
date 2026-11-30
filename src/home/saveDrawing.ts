import type { Home } from '@grail/core'
import type { Note } from '../types'

/** Saves a drawing's vector scene and, if possible, a PNG preview of it. */
export async function saveDrawing(
  home: Home,
  saveNote: (note: Note) => Promise<Note>,
  note: Note,
  png: string,
  scene: string,
) {
  await home.writeScene(note.id, scene)
  let drawingPath: string | undefined
  try {
    drawingPath = await home.saveImage(`${note.id}.png`, png)
  } catch (e) {
    console.warn('Could not save the drawing preview', e)
  }
  await saveNote({ ...note, ...(drawingPath ? { drawingPath } : {}) })
}
