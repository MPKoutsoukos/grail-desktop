import { useCallback } from 'react'
import type { Settings } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import type { Home } from '@grail/core'
import { SIDECARS, currentTheme } from '@grail/core'
import { useSidecar } from './useSidecar'

const normalize = (input: unknown): Settings => {
  const raw = (input ?? {}) as Partial<Settings>
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    // Settings hold a copy of the theme; the built-in themes may have changed since.
    theme: currentTheme(raw.theme),
    cover: { ...DEFAULT_SETTINGS.cover, ...raw.cover },
  }
}

export function useSettings(home: Home | null) {
  const [settings, set, ready] = useSidecar<Settings>(home, SIDECARS.settings, DEFAULT_SETTINGS, normalize)
  const update = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      set((prev) => ({ ...prev, [key]: value }))
    },
    [set],
  )
  return { settings, ready, update }
}
