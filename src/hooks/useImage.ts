import { createContext, useContext, useEffect, useState } from 'react'
import type { Home } from '@grail/core'

export const HomeContext = createContext<Home | null>(null)
export const useHomeCtx = () => useContext(HomeContext)

/** Loads a picture from the notes folder as a displayable src. */
export function useImage(name: string | undefined): string | null {
  const home = useHomeCtx()
  // Remember which file the src belongs to, so a stale image never shows for a new name.
  const [loaded, setLoaded] = useState<{ name: string; src: string } | null>(null)
  useEffect(() => {
    if (!home || !name) return
    let cancelled = false
    home
      .loadImage(name)
      .then((src) => {
        if (!cancelled) setLoaded({ name, src })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [home, name])
  return loaded && loaded.name === name ? loaded.src : null
}
