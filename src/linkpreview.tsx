// Link preview cards (title, description, image, site) under links in notes, as on the phone.
// Privacy: a page is only fetched when the user clicks Preview and confirms, or for every link once
// "Always" is on (Settings → Link previews). For YouTube we ask YouTube's oEmbed endpoint instead.
// Requests go through Tauri's HTTP client rather than the webview's fetch, so CORS doesn't block them.
// Previews are cached in the app's own storage, not in the notes folder.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import { IS_TAURI } from './home/folder'
import { Icon } from './ui/icons'

export type Preview = { title: string; description: string; site: string; image: string | null; at: number }

/** A bare web address in text (trailing punctuation stays out of it). */
const URL_RE = /https?:\/\/[^\s<>()[\]"'`]+[^\s<>()[\]"'`.,;:!?]/g
const urlsIn = (text: string) => [...new Set([...text.matchAll(URL_RE)].map((m) => m[0]))]
const siteOf = (url: string) =>
  (/^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] ?? url).replace(/^www\./i, '').toLowerCase()
const originOf = (url: string) => /^(https?:\/\/[^/?#]+)/i.exec(url)?.[1] ?? ''

// The "Always" setting, passed down from the app's settings.

const Ctx = createContext<{ always: boolean; setAlways: (v: boolean) => void }>({
  always: false,
  setAlways: () => {},
})
export function PreviewsProvider({
  always,
  setAlways,
  children,
}: {
  always: boolean
  setAlways: (v: boolean) => void
  children: ReactNode
}) {
  return <Ctx.Provider value={{ always, setAlways }}>{children}</Ctx.Provider>
}

// Cache, in the app's own storage.

const KEY = 'grail-link-previews'
const MAX_PICTURE = 600 * 1024
const listeners = new Set<() => void>()

function all(): Record<string, Preview> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}
function keep(url: string, p: Preview) {
  const next = { ...all(), [url]: p }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...next, [url]: { ...p, image: null } }))
    } catch {
      /* full */
    }
  }
  listeners.forEach((listener) => listener())
}

/** fetch (Tauri's HTTP client in the desktop app) with a 10 second timeout. */
const fetchWithTimeout = (url: string, init: RequestInit = {}) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  return (IS_TAURI ? tauriFetch : fetch)(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timeout),
  )
}

function absoluteUrl(pageUrl: string, url: string) {
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('/')) return originOf(pageUrl) + url
  if (/^https?:/i.test(url)) return url
  return `${originOf(pageUrl)}/${url}`
}

/** Downloads a preview image as a data URL (null if it fails, isn't an image, or is too big). */
async function imageDataUrl(pageUrl: string, src: string | null | undefined): Promise<string | null> {
  if (!src) return null
  const absolute = absoluteUrl(pageUrl, src)
  try {
    const response = await fetchWithTimeout(absolute)
    if (!response.ok) return null
    const blob = await response.blob()
    if (blob.size > MAX_PICTURE || !blob.type.startsWith('image/')) return null
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function metaContent(doc: Document, ...names: string[]): string {
  for (const name of names) {
    const tag = doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`)
    const content = tag?.getAttribute('content')?.trim()
    if (content) return content
  }
  return ''
}

async function fetchPreview(url: string): Promise<Preview> {
  const site = siteOf(url)
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(site)) {
    const response = await fetchWithTimeout(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
    )
    if (response.ok) {
      const video = await response.json()
      return {
        title: String(video.title ?? ''),
        description: String(video.author_name ?? ''),
        site: 'YouTube',
        image: await imageDataUrl(url, video.thumbnail_url),
        at: Date.now(),
      }
    }
  }
  const response = await fetchWithTimeout(url, {
    headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en' },
  })
  if (!response.ok) throw new Error(`The page answered ${response.status}`)
  if ((response.headers.get('content-type') ?? '').startsWith('image/'))
    return { title: '', description: '', site, image: await imageDataUrl(url, url), at: Date.now() }
  // Parsed as an inert document: nothing in it runs, loads or touches the app.
  const doc = new DOMParser().parseFromString((await response.text()).slice(0, 500_000), 'text/html')
  return {
    title: metaContent(doc, 'og:title', 'twitter:title') || doc.title.trim(),
    description: metaContent(doc, 'og:description', 'twitter:description', 'description'),
    site: metaContent(doc, 'og:site_name') || site,
    image: await imageDataUrl(url, metaContent(doc, 'og:image', 'og:image:url', 'twitter:image')),
    at: Date.now(),
  }
}

export function LinkCards({ text }: { text: string }) {
  const urls = urlsIn(text).slice(0, 5)
  if (!urls.length) return null
  return (
    <div className="mt-4 space-y-2">
      {urls.map((u) => (
        <LinkCard key={u} url={u} />
      ))}
    </div>
  )
}

function LinkCard({ url }: { url: string }) {
  const { always, setAlways } = useContext(Ctx)
  const [preview, setPreview] = useState<Preview | null>(() => all()[url] ?? null)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const site = siteOf(url)

  useEffect(() => {
    const refresh = () => setPreview(all()[url] ?? null)
    listeners.add(refresh)
    return () => {
      listeners.delete(refresh)
    }
  }, [url])

  const load = async () => {
    setAsking(false)
    setBusy(true)
    setError(null)
    try {
      keep(url, await fetchPreview(url))
    } catch (e) {
      setError(e instanceof Error && e.name !== 'AbortError' ? e.message : 'The page didn’t answer')
    } finally {
      setBusy(false)
    }
  }
  // With "Always" on, fetch as soon as the card shows. Started from a timeout so the state updates in
  // load() don't run synchronously inside the effect.
  useEffect(() => {
    if (!always || preview || busy || error) return
    const timer = setTimeout(() => void load(), 0)
    return () => clearTimeout(timer)
  }, [always]) // eslint-disable-line react-hooks/exhaustive-deps

  if (preview) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="card block overflow-hidden transition hover:border-ink-surface2"
      >
        {preview.image && <img src={preview.image} alt="" className="aspect-[1.91] w-full object-cover" />}
        <div className="space-y-1 p-3">
          <p className="eyebrow">{preview.site}</p>
          {preview.title && (
            <p className="line-clamp-2 font-serif text-[17px] leading-snug text-paper">{preview.title}</p>
          )}
          {preview.description && (
            <p className="line-clamp-2 text-sm text-paper-dim">{preview.description}</p>
          )}
        </div>
      </a>
    )
  }
  return (
    <div className="card p-3">
      <div className="flex items-center gap-3">
        <Icon.link size={18} className="shrink-0 text-paper-dimmer" />
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 flex-1">
          <span className="block text-sm text-paper">{site}</span>
          <span className={`block truncate text-xs ${error ? 'text-red-400' : 'text-paper-dimmer'}`}>
            {error ?? url}
          </span>
        </a>
        {!asking && (
          <button
            className="btn-quiet h-9 min-h-0 shrink-0 px-3 text-sm"
            disabled={busy}
            onClick={() => (error ? void load() : setAsking(true))}
          >
            {busy ? <Icon.spinner size={16} className="animate-spin" /> : <Icon.eye size={16} />}
            {busy ? 'Fetching…' : error ? 'Try again' : 'Preview'}
          </button>
        )}
      </div>
      {asking && (
        <div className="mt-3 border-t border-ink-surface2 pt-3 text-sm text-paper-dim">
          <p className="mb-3">
            grail will fetch this page from <span className="text-paper">{site}</span> to show its title and
            picture. It only goes online when you ask, and sends nothing but the request for that page.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-quiet h-9 min-h-0 px-3" onClick={() => void load()}>
              Show
            </button>
            <button
              className="btn-quiet h-9 min-h-0 px-3"
              onClick={() => {
                setAlways(true)
                void load()
              }}
            >
              Always
            </button>
            <button className="h-9 px-3 text-paper-dimmer hover:text-paper" onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
