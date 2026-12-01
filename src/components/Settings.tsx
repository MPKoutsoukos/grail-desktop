import { useEffect, useState, type ReactNode } from 'react'
import type { Cover, ReadingFont, Settings as S } from '../types'
import { PRESETS, exportTheme, importThemeFile } from '../theme/themes'
import { READ_LAYOUTS } from '../readLayouts'
import { pickImages } from '../native/pick'
import { IS_TAURI, currentFolder, folderLabel, folderPath } from '../home/folder'
import { Row, Section, TopBar } from '../ui/primitives'

const READING_FONTS: { id: ReadingFont; family: string }[] = [
  { id: 'mono', family: "'JetBrains Mono Variable', monospace" },
  { id: 'serif', family: "'Newsreader Variable', Georgia, serif" },
  { id: 'sans', family: 'system-ui, sans-serif' },
]

/** One of several options: (*) terminal */
function Choice({
  label,
  hint,
  selected,
  onClick,
}: {
  label: string
  hint?: ReactNode
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className="block w-full py-1.5 text-left text-sm hover:bg-ink-surface"
    >
      <span className={selected ? 'text-accent' : 'text-paper-dimmer'}>{selected ? '(*) ' : '( ) '}</span>
      <span className={selected ? 'text-paper' : 'text-paper-dim'}>{label}</span>
      {hint && <span className="block pl-[4ch] text-xs text-paper-dimmer">{hint}</span>}
    </button>
  )
}

/** An on/off option: [x] echoes */
function Check({
  label,
  hint,
  on,
  onChange,
}: {
  label: string
  hint: string
  on: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <button
      role="checkbox"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="block w-full py-1.5 text-left text-sm hover:bg-ink-surface"
    >
      <span className={on ? 'text-accent' : 'text-paper-dimmer'}>{on ? '[x] ' : '[ ] '}</span>
      <span className="text-paper">{label}</span>
      <span className="block pl-[4ch] text-xs text-paper-dimmer">{hint}</span>
    </button>
  )
}

export function Settings({
  settings,
  onUpdate,
  onClose,
  onImportNow,
  onChangeFolder,
  onOpenTour,
  onOpenShortcuts,
  onOpenAbout,
}: {
  settings: S
  onUpdate: <K extends keyof S>(key: K, value: S[K]) => void
  onClose: () => void
  onImportNow: () => void
  onChangeFolder: () => void
  onOpenTour: () => void
  onOpenShortcuts: () => void
  onOpenAbout: () => void
}) {
  const setCover = (change: Partial<Cover>) => onUpdate('cover', { ...settings.cover, ...change })
  // An imported theme isn't a preset, but it should still show as the selected one.
  const themes = PRESETS.some((preset) => preset.id === settings.theme.id)
    ? PRESETS
    : [...PRESETS, settings.theme]
  const [path, setPath] = useState(() => folderLabel(currentFolder()))
  useEffect(() => {
    folderPath(currentFolder())
      .then(setPath)
      .catch(() => {})
  }, [])

  return (
    <div className="page pb-24 view-enter">
      <TopBar title="settings" onBack={onClose} />

      <Section title="Your notes">
        {IS_TAURI && (
          <Row
            title="home folder"
            hint={<span className="break-all">{path}</span>}
            onClick={onChangeFolder}
          />
        )}
        <Row title="show the tour" hint="the introduction from the first start" onClick={onOpenTour} />
        <Row title="keyboard shortcuts" hint="press ? anywhere to see them" onClick={onOpenShortcuts} />
      </Section>

      <Section title="Theme">
        <div className="py-1">
          {themes.map((theme) => (
            <Choice
              key={theme.id}
              label={theme.name.toLowerCase()}
              selected={settings.theme.id === theme.id}
              onClick={() => onUpdate('theme', theme)}
            />
          ))}
        </div>
        <Row
          title="import a theme"
          hint="from a .json file"
          onClick={async () => {
            const theme = await importThemeFile()
            if (theme) onUpdate('theme', theme)
          }}
        />
        <Row
          title="export this theme"
          hint={`save “${settings.theme.name}” to share`}
          onClick={() => exportTheme(settings.theme)}
        />
      </Section>

      <Section title="Reading font">
        <div className="py-1">
          {READING_FONTS.map(({ id, family }) => (
            <Choice
              key={id}
              label={id}
              hint={<span style={{ fontFamily: family }}>The bus idea: a map of every stop.</span>}
              selected={settings.readingFont === id}
              onClick={() => onUpdate('readingFont', id)}
            />
          ))}
        </div>
      </Section>

      <Section title="Read layout">
        <div className="py-1">
          {READ_LAYOUTS.map((layout) => (
            <Choice
              key={layout.id}
              label={layout.name.toLowerCase()}
              hint={layout.hint}
              selected={settings.reviewTemplate === layout.id}
              onClick={() => onUpdate('reviewTemplate', layout.id)}
            />
          ))}
        </div>
      </Section>

      <Section title="Options">
        <div className="py-1">
          <Check
            label="echoes"
            hint="bring back an older fragment beside the notes list when no note is open"
            on={settings.echoes}
            onChange={(on) => onUpdate('echoes', on)}
          />
          <Check
            label="link previews"
            hint={
              settings.linkPreviews
                ? 'shown for every link: grail fetches the page by itself'
                : 'off: click [preview] under a link, and grail asks first'
            }
            on={settings.linkPreviews}
            onChange={(on) => onUpdate('linkPreviews', on)}
          />
          <Check
            label="cover"
            hint="a title page before your notes: click or press a key to enter"
            on={settings.cover.enabled}
            onChange={(on) => setCover({ enabled: on })}
          />
        </div>
        {settings.cover.enabled && (
          <div className="space-y-2 py-3 pl-[4ch]">
            <input
              className="field"
              value={settings.cover.title}
              placeholder="grail"
              onChange={(e) => setCover({ title: e.target.value })}
            />
            <input
              className="field"
              value={settings.cover.subtitle}
              placeholder="a subtitle: a line you like"
              onChange={(e) => setCover({ subtitle: e.target.value })}
            />
            <div className="flex items-center gap-3 text-sm">
              {settings.cover.image && (
                <img
                  src={settings.cover.image}
                  alt=""
                  className="h-12 w-12 border border-ink-surface2 object-cover"
                />
              )}
              <button
                className="text-paper-dim hover:text-paper"
                onClick={async () => {
                  const [image] = await pickImages(false)
                  if (image) setCover({ image: image.src })
                }}
              >
                [{settings.cover.image ? 'change image' : 'background image'}]
              </button>
              {settings.cover.image && (
                <button
                  className="text-paper-dim hover:text-paper"
                  onClick={() => setCover({ image: undefined })}
                >
                  [remove]
                </button>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section title="More">
        <Row title="import images" hint="pick images to add as notes" onClick={onImportNow} />
        <Row
          title="about grail"
          hint="the story, your notes on Google Drive, privacy, contact, licences"
          onClick={onOpenAbout}
        />
      </Section>
    </div>
  )
}
