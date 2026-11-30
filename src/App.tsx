import { useCallback, useEffect, useState } from 'react'
import { useLatest } from './hooks/useLatest'
import { useHome } from './hooks/useHome'
import { useKeyboard } from './hooks/useKeyboard'
import { useReview } from './hooks/useReview'
import { useSettings } from './hooks/useSettings'
import { useViews } from './hooks/useViews'
import { HomeContext } from './hooks/useImage'
import { pickImages, type ScreenshotRef } from './native/pick'
import { categoryPool, excerpt, isDeleted, looseTitle, noteKind, type Home } from '@grail/core'
import { format } from 'date-fns'
import { applyTheme } from './theme/themes'
import { clearConfirm, currentFolder, folderLabel, folderNeeded, pendingConfirm } from './home/folder'
import { NotesPane } from './components/NotesPane'
import { pickEcho } from './notes/echo'
import { Sidebar, type Section as Tab } from './components/Sidebar'
import { CategoriesView } from './components/CategoriesView'
import { NoteEditor } from './components/NoteEditor'
import { ReviewView } from './components/ReviewView'
import { ImportSheet } from './components/ImportSheet'
import { Settings } from './components/Settings'
import { Shortcuts } from './components/Shortcuts'
import { About, Licences } from './components/About'
import { PreviewsProvider } from './linkpreview'
import { CoverScreen } from './components/CoverScreen'
import { FolderChosen, FolderPicker, Tour } from './components/FolderPicker'
import { DrawingCanvas } from './components/DrawingCanvas'
import { Icon, Wordmark } from './ui/icons'
import type { Note, NoteType } from './types'

type Overlay = 'settings' | 'about' | 'licences' | null

/** What Esc or the back button goes to from each overlay. */
const OVERLAY_PARENT: Record<Exclude<Overlay, null>, Overlay> = {
  licences: 'about',
  about: 'settings',
  settings: null,
}

function App() {
  const { home, notes, loading, error, saveNote, createNote, deleteNote, setFolder } = useHome()
  const review = useReview(home)
  const { settings, ready: settingsReady, update } = useSettings(home)
  const { views, addView, removeView } = useViews(home)

  const [tab, setTab] = useState<Tab>('browse')
  const [openId, setOpenId] = useState<string | null>(null)
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [scoped, setScoped] = useState<string | null>(null) // a #tag whose read is open
  const [search, setSearch] = useState('')
  const [importing, setImporting] = useState<ScreenshotRef[]>([])
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  // First start and folder changes.
  const [tourDone, setTourDone] = useState(false) // on first start the tour comes before the folder choice
  const [touring, setTouring] = useState(false) // Settings → Show the tour
  const [changingFolder, setChangingFolder] = useState(false)
  const [confirm, setConfirm] = useState(pendingConfirm) // a folder was just chosen: say which one is in use
  const [entered, setEntered] = useState(() => sessionFlag('grail_entered'))

  useEffect(() => {
    applyTheme(settings.theme)
  }, [settings.theme])
  useEffect(() => {
    document.documentElement.dataset.read = settings.readingFont
  }, [settings.readingFont])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, openId, overlay, scoped])

  /** Closes the open note, overlay and tag read. */
  const closeAll = () => {
    setOpenId(null)
    setOverlay(null)
    setScoped(null)
  }
  const showTab = (next: Tab) => {
    closeAll()
    setTab(next)
  }
  const openSettings = () => {
    setOpenId(null)
    setOverlay('settings')
  }
  const newNote = async (type: NoteType) => {
    const note = await createNote(type)
    setOpenId(note.id)
  }

  // Back (mouse back button, browser back, Esc) closes the topmost thing.
  const current = useLatest({ openId, overlay, scoped })
  const back = useCallback(() => {
    const { openId, overlay, scoped } = current.current
    if (openId) setOpenId(null)
    else if (overlay) setOverlay(OVERLAY_PARENT[overlay])
    else if (scoped) setScoped(null)
    else return false
    return true
  }, [current])
  useEffect(() => {
    const onPop = () => void back()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [back])
  useEffect(() => {
    if (openId || overlay || scoped) window.history.pushState({ grail: true }, '')
  }, [openId, overlay, scoped])

  useKeyboard({
    back,
    newNote: (type) => void newNote(type),
    openSettings,
    showTab,
    shortcutsOpen,
    setShortcutsOpen,
  })

  // ---- screens before the main app: folder choice, tour, errors, cover, loading ----
  if (folderNeeded()) {
    return tourDone ? (
      <FolderPicker onChosen={(c, o) => void setFolder(c, o)} />
    ) : (
      <Tour welcome onDone={() => setTourDone(true)} />
    )
  }
  if (touring) return <Tour closeLabel="Close" doneLabel="Done" onDone={() => setTouring(false)} />
  if (changingFolder) {
    return (
      <FolderPicker
        initial={false}
        current={currentFolder()}
        noteCount={notes.length}
        onChosen={(c, o) => void setFolder(c, o)}
        onCancel={() => setChangingFolder(false)}
      />
    )
  }
  if (error) return <FolderError message={error} onChooseAnother={() => setChangingFolder(true)} />
  if (!settingsReady && loading) return <Splash />
  if (settings.cover.enabled && !entered) {
    return (
      <CoverScreen
        cover={settings.cover}
        ready={!loading}
        onEnter={() => {
          setEntered(true)
          setSessionFlag('grail_entered')
        }}
      />
    )
  }
  if (loading || !home) return <Splash />
  if (confirm) {
    const done = () => {
      clearConfirm()
      setConfirm(null)
    }
    return (
      <FolderChosen
        folder={currentFolder()}
        first={confirm === 'first'}
        notes={notes.length}
        plain={notes.filter((n) => n.plain).length}
        onDone={done}
        onAgain={() => {
          done()
          setChangingFolder(true)
        }}
      />
    )
  }

  // ---- the main app ------------------------------------------------------------
  const timeline = notes.filter((n) => noteKind(n) === 'timeline' && !isDeleted(n))
  const loose = notes.filter((n) => noteKind(n) === 'loose' && !isDeleted(n))
  const mainRead = review.view('', timeline)
  const open = (n: Note) => setOpenId(n.id)

  const makeLoose = async (id: string) => {
    const note = notes.find((n) => n.id === id)
    if (!note) return
    mainRead.restore(id)
    await saveNote({ ...note, title: looseTitle(note) })
  }

  const askDelete = (id: string) => {
    const note = notes.find((n) => n.id === id)
    if (!note) return
    const question = isDeleted(note)
      ? 'This note is already in #deleted. Delete it for good? Its file and pictures go, and it can’t be brought back.'
      : 'Delete this note? It moves to #deleted: hidden everywhere, but search #deleted to find it again.'
    if (window.confirm(question)) {
      if (openId === id) setOpenId(null)
      void deleteNote(id)
    }
  }

  const importSelected = async (selected: ScreenshotRef[]) => {
    for (const shot of selected) {
      const note = await createNote('media')
      const mediaPath = await home.saveImage(`${note.id}-media`, shot.src)
      await saveNote({ ...note, mediaPath })
    }
    setImporting([])
  }

  // Notes tab: sidebar | note list | open note. Everything else: sidebar | page.
  const openNote = notes.find((n) => n.id === openId) ?? null
  const withList = tab === 'browse' && !overlay && !scoped

  const page = (() => {
    if (openNote?.type === 'drawing') {
      return (
        <DrawingCanvas
          note={openNote}
          loadDrawing={home.loadImage.bind(home)}
          loadScene={home.readScene.bind(home)}
          onPersist={(n, png, scene) => saveDrawing(home, saveNote, n, png, scene)}
          onDelete={deleteNote}
          onClose={() => setOpenId(null)}
        />
      )
    }
    if (openNote) {
      return (
        <NoteEditor
          key={openNote.id}
          note={openNote}
          onSave={saveNote}
          onDelete={deleteNote}
          onClose={() => setOpenId(null)}
          showBack={!withList}
          onAttach={async (n, dataUrl) => {
            const mediaPath = await home.saveImage(`${n.id}-media`, dataUrl)
            await saveNote({ ...n, mediaPath })
          }}
        />
      )
    }
    if (overlay === 'licences') return <Licences onClose={() => setOverlay('about')} />
    if (overlay === 'about') {
      return <About onClose={() => setOverlay('settings')} onOpenLicences={() => setOverlay('licences')} />
    }
    if (overlay === 'settings') {
      return (
        <Settings
          settings={settings}
          onUpdate={update}
          onClose={() => setOverlay(null)}
          onImportNow={async () => {
            const picked = await pickImages()
            if (picked.length) setImporting(picked)
          }}
          onChangeFolder={() => {
            setOverlay(null)
            setChangingFolder(true)
          }}
          onOpenTour={() => {
            setOverlay(null)
            setTouring(true)
          }}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenAbout={() => setOverlay('about')}
        />
      )
    }
    if (scoped) {
      const tagRead = review.view(scoped, categoryPool(notes, scoped))
      return (
        <ReviewView
          title={`#${scoped}`}
          template={settings.reviewTemplate}
          compiled={tagRead.compiled}
          removedNotes={tagRead.removedNotes}
          onEdit={setOpenId}
          onMove={tagRead.move}
          onRemove={tagRead.remove}
          onDelete={deleteNote}
          onRestore={tagRead.restore}
          onClearRemoved={tagRead.clearRemoved}
          onExit={() => setScoped(null)}
        />
      )
    }
    if (tab === 'review') {
      return (
        <ReviewView
          template={settings.reviewTemplate}
          compiled={mainRead.compiled}
          loose={loose}
          removedNotes={mainRead.removedNotes}
          onEdit={setOpenId}
          onMove={mainRead.move}
          onRemove={mainRead.remove}
          onDelete={deleteNote}
          onMakeLoose={makeLoose}
          onRestore={mainRead.restore}
          onClearRemoved={mainRead.clearRemoved}
        />
      )
    }
    if (tab === 'categories') {
      return (
        <CategoriesView
          notes={notes}
          views={views}
          onOpen={open}
          onSaveView={addView}
          onDeleteView={removeView}
          onReview={setScoped}
          header={null}
        />
      )
    }
    return (
      <NothingOpen notes={notes} echoes={settings.echoes} onOpen={open} onNew={() => void newNote('text')} />
    )
  })()

  const left = withList ? '34rem' : '14rem' // sidebar 14rem, plus 20rem for the note list
  return (
    <HomeContext.Provider value={home}>
      <PreviewsProvider always={settings.linkPreviews} setAlways={(v) => update('linkPreviews', v)}>
        <Sidebar
          section={tab}
          onSection={showTab}
          notes={notes}
          views={views}
          search={withList ? search : ''}
          onSearch={setSearch}
          onReadTag={(tag) => {
            closeAll()
            setScoped(tag)
          }}
          onNew={(type) => {
            showTab('browse')
            void newNote(type)
          }}
          onSettings={openSettings}
          homeName={folderLabel(currentFolder()).split(/[\\/]/).filter(Boolean).pop() ?? 'Home'}
          settingsOn={overlay !== null}
        />
        {withList && (
          <div className="fixed inset-y-0 left-56 z-10 w-80 border-r border-ink-surface2/70 bg-ink-surface/30">
            <NotesPane
              notes={notes}
              search={search}
              onSearch={setSearch}
              selectedId={openId}
              onOpen={open}
              onDelete={askDelete}
              onNew={() => void newNote('text')}
            />
          </div>
        )}
        <main style={{ paddingLeft: left, ['--content-left' as string]: left }} className="min-h-[100dvh]">
          {page}
        </main>
        {shortcutsOpen && <Shortcuts onClose={() => setShortcutsOpen(false)} />}
        {importing.length > 0 && (
          <ImportSheet candidates={importing} onImport={importSelected} onDismiss={() => setImporting([])} />
        )}
      </PreviewsProvider>
    </HomeContext.Provider>
  )
}

/** Saves a drawing's vector scene and, if possible, a PNG preview of it. */
async function saveDrawing(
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

// sessionStorage throws in some private-browsing modes; treat that as "not set".
function sessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}
function setSessionFlag(key: string) {
  try {
    sessionStorage.setItem(key, '1')
  } catch {
    // Ignore: the cover just shows again next time.
  }
}

function Splash() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink">
      <Wordmark size={44} className="breathe text-accent-light" />
    </div>
  )
}

function FolderError({ message, onChooseAnother }: { message: string; onChooseAnother: () => void }) {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-ink p-8 text-center">
      <div>
        <Icon.alert size={28} className="mx-auto mb-3 text-red-400" />
        <p className="mb-1 font-serif text-xl text-paper">Couldn’t open your home folder</p>
        <p className="mb-5 text-sm text-paper-dimmer">{message}</p>
        <button className="btn-quiet" onClick={onChooseAnother}>
          Choose another folder
        </button>
      </div>
    </div>
  )
}

/** The right-hand pane when no note is open: an echo, and how to start. */
function NothingOpen({
  notes,
  echoes,
  onOpen,
  onNew,
}: {
  notes: Note[]
  echoes: boolean
  onOpen: (n: Note) => void
  onNew: () => void
}) {
  const [salt, setSalt] = useState(0)
  const echo = echoes ? pickEcho(notes, salt) : null
  return (
    <div className="grid min-h-[100dvh] place-items-center px-10">
      <div className="w-full max-w-md text-center">
        {echo ? (
          <div className="mb-8 text-left">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-accent-light">
              <Icon.sparkle size={12} /> An echo from {format(echo.created, 'd MMMM yyyy')}
              <button
                onClick={() => setSalt((s) => s + 1)}
                title="Another echo"
                className="ml-auto rounded p-1 text-paper-dimmer hover:bg-ink-surface hover:text-paper"
              >
                <Icon.shuffle size={13} />
              </button>
            </p>
            <button
              onClick={() => onOpen(echo)}
              className="reading block w-full rounded-lg p-3 text-left text-[18px] italic leading-relaxed text-paper-dim hover:bg-ink-surface"
            >
              “{excerpt(echo.body, 260)}”
            </button>
          </div>
        ) : null}
        <p className="text-[13px] text-paper-dimmer">
          Pick a note on the left, or{' '}
          <button onClick={onNew} className="text-accent-light hover:underline">
            write a new one
          </button>{' '}
          (Ctrl+N).
        </p>
      </div>
    </div>
  )
}

export default App
