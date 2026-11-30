// The desktop app's FileStores: a real folder through Tauri, or IndexedDB for
// the web build. Notes and everything else sit on @grail/core's FileStore.

import {
  parseFrontmatter,
  stringifyFrontmatter,
  dataUrlToBytes,
  extForMime,
  writeText,
  type FileStore,
} from '@grail/core'
import type { HomeFolder } from './folder'

// Web build: files in IndexedDB.

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('grail', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function idbStore(): FileStore {
  const db = openDb()
  const inTransaction = async <T>(
    mode: IDBTransactionMode,
    request: (files: IDBObjectStore) => IDBRequest<T>,
  ) => {
    const database = await db
    return new Promise<T>((resolve, reject) => {
      const pending = request(database.transaction('files', mode).objectStore('files'))
      pending.onsuccess = () => resolve(pending.result)
      pending.onerror = () => reject(pending.error)
    })
  }
  return {
    list: async () => (await inTransaction('readonly', (files) => files.getAllKeys())).map(String),
    read: async (name) => {
      const bytes = await inTransaction<Uint8Array | undefined>('readonly', (files) => files.get(name))
      if (!bytes) throw new Error(`not found: ${name}`)
      return bytes
    },
    write: async (name, data) => {
      await inTransaction('readwrite', (files) => files.put(data, name))
    },
    remove: async (name) => {
      await inTransaction('readwrite', (files) => files.delete(name))
    },
  }
}

// One-time move of the oldest web builds' localStorage notes into IndexedDB.
async function migrateLocalStorage(store: FileStore) {
  const keys = Object.keys(localStorage)
  if (!keys.some((k) => k.startsWith('grail_note_'))) return
  for (const key of keys) {
    const raw = localStorage.getItem(key)
    if (raw == null) continue
    if (key.startsWith('grail_note_')) {
      const id = key.slice('grail_note_'.length)
      const { data, body } = parseFrontmatter(raw)
      for (const field of ['drawingPath', 'mediaPath'] as const) {
        const value = data[field]
        if (typeof value === 'string' && value.startsWith('data:')) {
          const { bytes, mime } = dataUrlToBytes(value)
          const file = field === 'drawingPath' ? `${id}.png` : `${id}-media.${extForMime(mime)}`
          await store.write(file, bytes)
          data[field] = file
        }
      }
      await writeText(store, `${id}.md`, stringifyFrontmatter(data, body))
    } else if (key.startsWith('grail_scene_'))
      await writeText(store, `${key.slice('grail_scene_'.length)}.scene.json`, raw)
    else if (key === 'grail_review_state') await writeText(store, 'grail-review.json', raw)
    else if (key === 'grail_settings') await writeText(store, 'grail-settings.json', raw)
    else if (key === 'grail_views') await writeText(store, 'grail-views.json', raw)
    else continue
    localStorage.removeItem(key)
  }
}

// Desktop app: a real folder, through Tauri's fs plugin.

async function tauriStore(folder: HomeFolder): Promise<FileStore> {
  const fs = await import('@tauri-apps/plugin-fs')
  const absolute = folder.kind === 'tauri' && !!folder.value
  const options = absolute ? {} : { baseDir: fs.BaseDirectory.AppData }
  const dir = absolute ? folder.value! : 'grail-home'
  const pathOf = (name: string) => `${dir}/${name}`
  // A new home (the default Documents/grail, or a folder typed in) may not exist yet.
  try {
    if (!(await fs.exists(dir, options))) await fs.mkdir(dir, { ...options, recursive: true })
  } catch {
    /* exists, or the error shows on first read */
  }
  // Atomic replace: a crash mid-write never leaves a half-written note.
  const replace = async (name: string, write: (tmp: string) => Promise<void>) => {
    const tmp = pathOf(`.${name}.grail-tmp`)
    await write(tmp)
    await fs.rename(tmp, pathOf(name), { oldPathBaseDir: options.baseDir, newPathBaseDir: options.baseDir })
  }
  return {
    list: async () => (await fs.readDir(dir, options)).filter((e) => e.isFile).map((e) => e.name),
    read: (name) => fs.readFile(pathOf(name), options),
    write: (name, data) => replace(name, (tmp) => fs.writeFile(tmp, data, options)),
    remove: async (name) => {
      try {
        await fs.remove(pathOf(name), options)
      } catch {
        /* gone */
      }
    },
    readText: (name) => fs.readTextFile(pathOf(name), options),
    writeText: (name, data) => replace(name, (tmp) => fs.writeTextFile(tmp, data, options)),
    stat: async (name) => {
      try {
        const info = await fs.stat(pathOf(name), options)
        return { size: info.size, mtime: info.mtime ? info.mtime.getTime() : 0 }
      } catch {
        return null
      }
    },
  }
}

export async function openStore(folder: HomeFolder): Promise<FileStore> {
  if (folder.kind === 'browser') {
    const store = idbStore()
    await migrateLocalStorage(store)
    return store
  }
  return tauriStore(folder)
}
