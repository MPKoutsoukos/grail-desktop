import {
  BrushCleaning,
  Circle,
  Eraser,
  ImagePlus,
  Minus,
  Pencil,
  RectangleHorizontal,
  Redo2,
  Undo2,
} from 'lucide-react'
import { DRAWING_COLORS, DRAWING_SIZES, type Tool } from '@grail/core'
import { STROKE } from '../../ui/icons'

const TOOLS: { tool: Tool; Icon: typeof Pencil; label: string }[] = [
  { tool: 'pen', Icon: Pencil, label: 'Pen' },
  { tool: 'eraser', Icon: Eraser, label: 'Eraser' },
  { tool: 'line', Icon: Minus, label: 'Line' },
  { tool: 'rect', Icon: RectangleHorizontal, label: 'Rectangle' },
  { tool: 'ellipse', Icon: Circle, label: 'Ellipse' },
]

const iconButton = 'grid h-10 w-10 place-items-center rounded-xl transition-colors'
const Divider = () => <span className="h-6 w-px bg-ink-surface2" />

/** The bar under the canvas: tools, colours, sizes, then undo/redo, trace image and clear. */
export function DrawToolbar({
  tool,
  color,
  strokeWidth,
  canUndo,
  canRedo,
  onTool,
  onColor,
  onStrokeWidth,
  onUndo,
  onRedo,
  onTraceImage,
  onClear,
}: {
  tool: Tool
  color: string
  strokeWidth: number
  canUndo: boolean
  canRedo: boolean
  onTool: (tool: Tool) => void
  onColor: (color: string) => void
  onStrokeWidth: (width: number) => void
  onUndo: () => void
  onRedo: () => void
  onTraceImage: (file: File) => void
  onClear: () => void
}) {
  return (
    <div
      className="mx-3 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-ink-surface p-2"
      style={{ marginBottom: 'calc(var(--safe-bottom) + 0.75rem)' }}
    >
      <div className="flex items-center gap-0.5">
        {TOOLS.map(({ tool: value, Icon, label }) => (
          <button
            key={value}
            onClick={() => onTool(value)}
            aria-label={label}
            title={label}
            className={`${iconButton} ${tool === value ? 'bg-accent text-[#fffaf2]' : 'text-paper-dim hover:bg-ink-surface2'}`}
          >
            <Icon size={19} strokeWidth={STROKE} />
          </button>
        ))}
      </div>
      <Divider />
      <div className="flex items-center gap-1.5">
        {DRAWING_COLORS.map((swatch) => {
          // The eraser has no colour, so no swatch is selected while it's in use.
          const selected = color === swatch && tool !== 'eraser'
          return (
            <button
              key={swatch}
              onClick={() => onColor(swatch)}
              aria-label={`Color ${swatch}`}
              style={{ backgroundColor: swatch }}
              className={`h-7 w-7 rounded-full border border-black/30 transition-transform ${selected ? 'scale-110 ring-2 ring-accent-light ring-offset-2 ring-offset-ink-surface' : ''}`}
            />
          )
        })}
      </div>
      <Divider />
      <div className="flex items-center gap-0.5">
        {DRAWING_SIZES.map((size) => {
          const dot = Math.min(size, 14) + 3
          return (
            <button
              key={size}
              onClick={() => onStrokeWidth(size)}
              aria-label={`Size ${size}`}
              className={`${iconButton} ${strokeWidth === size ? 'bg-ink-surface2' : 'hover:bg-ink-surface2/60'}`}
            >
              <span className="rounded-full bg-paper" style={{ width: dot, height: dot }} />
            </button>
          )
        })}
      </div>
      <div className="ml-auto flex items-center gap-0.5 text-paper-dim">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          className={`${iconButton} hover:bg-ink-surface2 disabled:opacity-30`}
        >
          <Undo2 size={19} strokeWidth={STROKE} />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          className={`${iconButton} hover:bg-ink-surface2 disabled:opacity-30`}
        >
          <Redo2 size={19} strokeWidth={STROKE} />
        </button>
        <label
          aria-label="Trace over an image"
          title="Trace over an image"
          className={`${iconButton} cursor-pointer hover:bg-ink-surface2`}
        >
          <ImagePlus size={19} strokeWidth={STROKE} />
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onTraceImage(file)
              e.target.value = '' // so picking the same file again still fires onChange
            }}
          />
        </label>
        <button
          onClick={() => {
            if (confirm('Clear the whole drawing?')) onClear()
          }}
          aria-label="Clear"
          title="Clear"
          className={`${iconButton} hover:bg-ink-surface2`}
        >
          <BrushCleaning size={19} strokeWidth={STROKE} />
        </button>
      </div>
    </div>
  )
}
