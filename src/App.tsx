import { useCallback, useEffect, useState } from 'react'
import { useLatest } from './hooks/useLatest'
import { useHome } from './hooks/useHome'
import { useKeyboard } from './hooks/useKeyboard'
import { useReadOrder } from './hooks/useReadOrder'
import { useSettings } from './hooks/useSettings'
import { useViews } from './hooks/useViews'
import { HomeContext } from './hooks/useImage'
import { pickImages, type ScreenshotRef } from './native/pick'
import { taggedNotes, isDeleted, looseTitle, noteKind } from '@grail/core'
import { applyTheme } from './theme/themes'
import { clearConfirm, currentFolder, folderLabel, folderNeeded, pendingConfirm } from './home/folder'
import { NotesPane } from './components/NotesPane'
import { Sidebar, type Section as Tab } from './components/Sidebar'
import { StatusBar } from './components/StatusBar'
import { TagsView } from './components/TagsView'
import { NoteEditor } from './components/NoteEditor'
import { ReadView } from './components/ReadView'
import { ImportSheet } from './components/ImportSheet'
import { Settings } from './components/Settings'
import { Shortcuts } from './components/Shortcuts'
import { About, Licences } from './components/About'
import { PreviewsProvider } from './linkpreview'
import { CoverScreen } from './components/CoverScreen'
import { FolderChosen, FolderPicker } from './components/FolderPicker'
import { Tour } from './components/Tour'
import { DrawingCanvas } from './components/DrawingCanvas'
import { FolderError, NothingOpen, Splash } from './components/StatusScreens'
import { saveDrawing } from './home/saveDrawing'
import { sessionFlag, setSessionFlag } from './session'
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
  const readOrder = useReadOrder(home)
  const { settings, ready: settingsReady, update } = useSettings(home)
  const { views, addView, removeView } = useViews(home)

  const [tab, setTab] = useState<Tab>('browse')
  const [openId, setOpenId] = useState<string | null>(null)
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [readTag, setReadTag] = useState<string | null>(null) // a #tag whose Read is open
  const [search, setSearch] = useState('')
  const [importing, setImporting] = useState<ScreenshotRef[]>([])
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  // First run and folder changes.
  const [tourDone, setTourDone] = useState(false) // on first run the tour comes before the folder choice
  const [touring, setTouring] = useState(false) // Settings → Show the tour
  const [changingFolder, setChangingFolder] = useState(false)
  // Set after the window reloads into a newly chosen folder: show which folder is now in use.
  const [folderConfirm, setFolderConfirm] = useState(pendingConfirm)
  const [entered, setEntered] = useState(() => sessionFlag('grail_entered')) // past the cover screen

  useEffect(() => {
    applyTheme(settings.theme)
  }, [settings.theme])
  useEffect(() => {
    document.documentElement.dataset.read = settings.readingFont
  }, [settings.readingFont])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, openId, overlay, readTag])

  /** Closes the open note, overlay and tag Read. */
  const closeAll = () => {
    setOpenId(null)
    setOverlay(null)
    setReadTag(null)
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
  const current = useLatest({ openId, overlay, readTag })
  const back = useCallback(() => {
    const { openId, overlay, readTag } = current.current
    if (openId) setOpenId(null)
    else if (overlay) setOverlay(OVERLAY_PARENT[overlay])
    else if (readTag) setReadTag(null)
    else return false
    return true
  }, [current])
  useEffect(() => {
    const onPop = () => void back()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [back])
  useEffect(() => {
    if (openId || overlay || readTag) window.history.pushState({ grail: true }, '')
  }, [openId, overlay, readTag])

  useKeyboard({
    back,
    newNote: (type) => void newNote(type),
    openSettings,
    showTab,
    shortcutsOpen,
    setShortcutsOpen,
  })

  // Screens shown instead of the app: first run, the tour, changing folder, errors, cover, loading.
  if (folderNeeded()) {
    return tourDone ? (
      <FolderPicker onChosen={(folder, options) => void setFolder(folder, options)} />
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
        onChosen={(folder, options) => void setFolder(folder, options)}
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
  if (folderConfirm) {
    const done = () => {
      clearConfirm()
      setFolderConfirm(null)
    }
    return (
      <FolderChosen
        folder={currentFolder()}
        first={folderConfirm === 'first'}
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

  const dated = notes.filter((n) => noteKind(n) === 'dated' && !isDeleted(n))
  const loose = notes.filter((n) => noteKind(n) === 'loose' && !isDeleted(n))
  const mainRead = readOrder.view('', dated)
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
    if (confirm(question)) {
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
  const withList = tab === 'browse' && !overlay && !readTag

  const renderPage = () => {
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
    if (readTag) {
      const tagRead = readOrder.view(readTag, taggedNotes(notes, readTag))
      return (
        <ReadView
          title={`#${readTag}`}
          template={settings.reviewTemplate}
          notes={tagRead.notes}
          removedNotes={tagRead.removedNotes}
          onEdit={setOpenId}
          onMove={tagRead.move}
          onRemove={tagRead.remove}
          onDelete={deleteNote}
          onRestore={tagRead.restore}
          onClearRemoved={tagRead.clearRemoved}
          onExit={() => setReadTag(null)}
        />
      )
    }
    if (tab === 'read') {
      return (
        <ReadView
          template={settings.reviewTemplate}
          notes={mainRead.notes}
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
    if (tab === 'tags') {
      return (
        <TagsView
          notes={notes}
          views={views}
          onOpen={open}
          onSaveView={addView}
          onDeleteView={removeView}
          onRead={setReadTag}
          header={null}
        />
      )
    }
    return (
      <NothingOpen notes={notes} echoes={settings.echoes} onOpen={open} onNew={() => void newNote('text')} />
    )
  }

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
            setReadTag(tag)
          }}
          onNew={(type) => {
            showTab('browse')
            void newNote(type)
          }}
          onSettings={openSettings}
          settingsOn={overlay !== null}
        />
        {withList && (
          <div
            className="fixed left-56 top-0 z-10 w-80 border-r border-ink-surface2 bg-ink"
            style={{ bottom: 'var(--status-height)' }}
          >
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
        <main
          style={{
            paddingLeft: left,
            paddingBottom: 'var(--status-height)',
            ['--content-left' as string]: left,
          }}
          className="min-h-[100dvh]"
        >
          {renderPage()}
        </main>
        <StatusBar
          section={overlay || readTag ? null : tab}
          onSection={showTab}
          folder={folderLabel(currentFolder())}
          onShortcuts={() => setShortcutsOpen(true)}
        />
        {shortcutsOpen && <Shortcuts onClose={() => setShortcutsOpen(false)} />}
        {importing.length > 0 && (
          <ImportSheet candidates={importing} onImport={importSelected} onDismiss={() => setImporting([])} />
        )}
      </PreviewsProvider>
    </HomeContext.Provider>
  )
}

export default App
