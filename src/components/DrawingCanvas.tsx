// Drawing screen (Konva). The scene format is shared with the phone (@grail/core scene.ts): a scene
// has its own size and is scaled to fit the window, so a drawing looks the same on every device.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Stage, Layer, Rect, Image as KonvaImage } from 'react-konva'
import Konva from 'konva'
import { ArrowLeft, Trash2 } from 'lucide-react'
import {
  DRAWING_COLORS,
  DRAWING_PAPER,
  DRAWING_SIZES,
  fitScene,
  isDeleted,
  newElementId,
  normalizeElement,
  parseScene,
  sceneSize,
  type Scene,
  type SceneElement,
  type Tool,
} from '@grail/core'
import type { Note } from '../types'
import { useLatest } from '../hooks/useLatest'
import { STROKE } from '../ui/icons'
import { SceneShape } from './drawing/SceneShape'
import { DrawToolbar } from './drawing/DrawToolbar'

// Draw the stage at 1x instead of the device pixel ratio. A full-window stage at 2-3x is a large
// backing buffer that is slow to allocate and can freeze low-end devices. The saved PNG sets its own
// pixelRatio, so its quality is unaffected.
Konva.pixelRatio = 1

type Size = { w: number; h: number }
type Point = { x: number; y: number }

interface DrawingCanvasProps {
  note: Note
  loadDrawing: (path: string) => Promise<string>
  loadScene: (id: string) => Promise<string | null>
  onPersist: (note: Note, pngDataUrl: string, sceneJson: string) => Promise<void>
  onDelete: (id: string) => void
  onClose: () => void
}

function newElement(tool: Tool, stroke: string, strokeWidth: number, at: Point): SceneElement {
  const base = { id: newElementId(), tool, stroke, strokeWidth }
  if (tool === 'pen' || tool === 'eraser') return { ...base, points: [at.x, at.y] }
  if (tool === 'line') return { ...base, points: [at.x, at.y, at.x, at.y] }
  return { ...base, x: at.x, y: at.y, width: 0, height: 0 }
}

/** The element being drawn, after the pointer moved to `to`. */
function extendElement(element: SceneElement, start: Point, to: Point): SceneElement {
  if (element.tool === 'pen' || element.tool === 'eraser') {
    return { ...element, points: [...(element.points ?? []), to.x, to.y] }
  }
  if (element.tool === 'line') return { ...element, points: [start.x, start.y, to.x, to.y] }
  return { ...element, width: to.x - start.x, height: to.y - start.y }
}

export function DrawingCanvas({
  note,
  loadDrawing,
  loadScene,
  onPersist,
  onDelete,
  onClose,
}: DrawingCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const dragStart = useRef<Point | null>(null) // set while a stroke is being drawn
  const dirty = useRef(false)

  const [viewport, setViewport] = useState<Size>({ w: 0, h: 0 })
  const viewportRef = useLatest(viewport)
  // The scene's own size, null until loaded. A new drawing takes the window's size.
  const [canvas, setCanvas] = useState<Size | null>(null)
  const [background, setBackground] = useState<string | undefined>()
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null)
  const [draft, setDraft] = useState<SceneElement | null>(null)
  const [title, setTitle] = useState(note.title)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(DRAWING_COLORS[0])
  const [strokeWidth, setStrokeWidth] = useState(DRAWING_SIZES[1])

  // Undo history: every state of the element list, and which one is shown.
  const [history, setHistory] = useState<SceneElement[][]>([[]])
  const [step, setStep] = useState(0)
  const elements = history[step]
  const commit = (next: SceneElement[]) => {
    setHistory((states) => [...states.slice(0, step + 1), next])
    setStep((current) => current + 1)
    dirty.current = true
  }

  // The Konva stage needs explicit pixel dimensions, so measure its wrapper.
  useLayoutEffect(() => {
    const measure = () => {
      const wrapper = wrapperRef.current
      if (wrapper) setViewport({ w: wrapper.clientWidth, h: wrapper.clientHeight })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Load the scene. Older drawings only have a PNG, which becomes the background, at its own size.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const scene = parseScene(await loadScene(note.id))
      if (cancelled) return
      if (scene) {
        setHistory([scene.elements])
        setStep(0)
        setBackground(scene.background)
        setCanvas(sceneSize(scene, viewportRef.current))
      } else if (note.drawingPath) {
        const src = await loadDrawing(note.drawingPath)
        if (cancelled) return
        setBackground(src)
        const image = new window.Image()
        image.onload = () => {
          if (!cancelled) setCanvas({ w: image.naturalWidth, h: image.naturalHeight })
        }
        image.src = src
      } else {
        setCanvas({ ...viewportRef.current })
      }
    })()
    return () => {
      cancelled = true
    }
    // Load once per note. Not keyed on note.drawingPath: it changes after the first save, and
    // reloading then would reset the undo history mid-edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id, loadScene, loadDrawing])

  // Konva draws images from an <img>, not a data URL.
  useEffect(() => {
    if (!background) return
    const image = new window.Image()
    image.onload = () => setBackgroundImage(image)
    image.src = background
  }, [background])

  const fit = canvas && viewport.w > 0 ? fitScene(canvas, viewport) : null
  /** The pointer position in scene coordinates. */
  const scenePointer = (): Point | null => {
    const position = stageRef.current?.getPointerPosition()
    if (!position || !fit) return null
    return { x: (position.x - fit.x) / fit.scale, y: (position.y - fit.y) / fit.scale }
  }

  const onPointerDown = () => {
    const at = scenePointer()
    if (!at) return
    dragStart.current = at
    setDraft(newElement(tool, tool === 'eraser' ? DRAWING_PAPER : color, strokeWidth, at))
  }
  const onPointerMove = () => {
    const start = dragStart.current
    const at = scenePointer()
    if (!start || !at) return
    setDraft((current) => current && extendElement(current, start, at))
  }
  const onPointerUp = () => {
    const drawing = dragStart.current !== null
    dragStart.current = null
    if (!drawing || !draft) return
    commit([...elements, normalizeElement(draft)])
    setDraft(null)
  }

  const traceImage = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      setBackground(reader.result as string)
      dirty.current = true
    }
    reader.readAsDataURL(file)
  }

  const persist = async (): Promise<boolean> => {
    const stage = stageRef.current
    if (!stage || !fit || !canvas) return false
    setSaving(true)
    setSaveError(null)
    try {
      // Let Konva draw the last stroke first, or a quick "back" can capture an incomplete frame.
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      // The preview is the scene at its own size, whatever the window's size.
      const png = stage.toDataURL({
        x: fit.x,
        y: fit.y,
        width: canvas.w * fit.scale,
        height: canvas.h * fit.scale,
        pixelRatio: 1 / fit.scale,
      })
      const scene: Scene = { width: canvas.w, height: canvas.h, background, elements }
      await onPersist({ ...note, title }, png, JSON.stringify(scene))
      dirty.current = false
      return true
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Failed to save drawing')
      return false
    } finally {
      setSaving(false)
    }
  }

  // Back button: save first, and stay if saving fails so nothing is lost.
  const close = async () => {
    if (dirty.current || title !== note.title) {
      if (!(await persist())) return
    }
    onClose()
  }

  // Autosave 800 ms after the last change, like the text editor, so leaving with the system back
  // button (which skips `close`) keeps the drawing. Strokes are committed on pointer-up, so this
  // never fires mid-stroke.
  const persistRef = useLatest(persist)
  useEffect(() => {
    if (!dirty.current && title === note.title) return
    const timer = setTimeout(() => void persistRef.current(), 800)
    return () => clearTimeout(timer)
  }, [history, step, background, title, note.title, persistRef])

  // Also save on unmount: the system back gesture can unmount this before the autosave fires.
  useEffect(() => {
    return () => {
      // Reads the latest persist at unmount time, on purpose.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (dirty.current) void persistRef.current()
    }
  }, [persistRef])

  const confirmDelete = () => {
    const question = isDeleted(note)
      ? 'This drawing is already in #deleted. Delete it for good? It can’t be brought back.'
      : 'Delete this drawing? It moves to #deleted: hidden everywhere, but search #deleted to find it again.'
    if (confirm(question)) {
      onDelete(note.id)
      onClose()
    }
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-ink text-paper view-enter">
      <header
        className="flex items-center gap-1 px-2 pb-1"
        style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}
      >
        <button onClick={close} aria-label="Back" className="icon-btn">
          <ArrowLeft size={20} strokeWidth={STROKE} />
        </button>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled"
          className="min-w-0 flex-1 bg-transparent font-serif text-xl text-paper outline-none placeholder:text-paper-dimmer"
        />
        <span className={`px-2 text-xs ${saveError ? 'text-red-400' : 'text-paper-dimmer'}`}>
          {saveError ?? (saving ? 'Saving…' : 'Saved')}
        </span>
        <button onClick={confirmDelete} aria-label="Delete" className="icon-btn hover:text-red-400">
          <Trash2 size={20} strokeWidth={STROKE} />
        </button>
      </header>

      <div
        ref={wrapperRef}
        className="mx-3 flex-1 overflow-hidden rounded-3xl border border-ink-surface2 bg-ink-surface/40 shadow-lift"
      >
        {viewport.w > 0 && fit && canvas && (
          <Stage
            ref={stageRef}
            width={viewport.w}
            height={viewport.h}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            style={{ touchAction: 'none' }}
          >
            {/* Paper and background image on one layer, strokes on another, so the eraser only cuts strokes. */}
            <Layer listening={false} x={fit.x} y={fit.y} scaleX={fit.scale} scaleY={fit.scale}>
              <Rect
                x={0}
                y={0}
                width={canvas.w}
                height={canvas.h}
                fill={DRAWING_PAPER}
                cornerRadius={4 / fit.scale}
              />
              {backgroundImage && background && (
                <KonvaImage image={backgroundImage} width={canvas.w} height={canvas.h} />
              )}
            </Layer>
            <Layer
              x={fit.x}
              y={fit.y}
              scaleX={fit.scale}
              scaleY={fit.scale}
              clipX={0}
              clipY={0}
              clipWidth={canvas.w}
              clipHeight={canvas.h}
            >
              {elements.map((element) => (
                <SceneShape key={element.id} element={element} />
              ))}
              {draft && <SceneShape element={draft} />}
            </Layer>
          </Stage>
        )}
      </div>

      <DrawToolbar
        tool={tool}
        color={color}
        strokeWidth={strokeWidth}
        canUndo={step > 0}
        canRedo={step < history.length - 1}
        onTool={setTool}
        onColor={(swatch) => {
          setColor(swatch)
          if (tool === 'eraser') setTool('pen')
        }}
        onStrokeWidth={setStrokeWidth}
        onUndo={() => setStep((current) => Math.max(0, current - 1))}
        onRedo={() => setStep((current) => Math.min(history.length - 1, current + 1))}
        onTraceImage={traceImage}
        onClear={() => commit([])}
      />
    </div>
  )
}
