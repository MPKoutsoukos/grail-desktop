import { Circle, Eraser, Minus, Pencil, RectangleHorizontal } from 'lucide-react'
import { DRAWING_COLORS, DRAWING_SIZES, type Tool } from '@grail/core'
import { STROKE } from '../../ui/icons'

const TOOLS: { tool: Tool; Icon: typeof Pencil; label: string }[] = [
  { tool: 'pen', Icon: Pencil, label: 'Pen' },
  { tool: 'eraser', Icon: Eraser, label: 'Eraser' },
  { tool: 'line', Icon: Minus, label: 'Line' },
  { tool: 'rect', Icon: RectangleHorizontal, label: 'Rectangle' },
  { tool: 'ellipse', Icon: Circle, label: 'Ellipse' },
]

const iconButton = 'grid h-10 w-10 place-items-center transition-colors'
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
      className="mx-3 mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink-surface2 py-2"
      style={{ marginBottom: 'calc(var(--safe-bottom) + 0.75rem)' }}
    >
      <div className="flex items-center gap-0.5">
        {TOOLS.map(({ tool: value, Icon, label }) => (
          <button
            key={value}
            onClick={() => onTool(value)}
            aria-label={label}
            title={label}
            className={`${iconButton} ${tool === value ? 'bg-accent text-on-accent' : 'text-paper-dim hover:bg-ink-surface2'}`}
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
              className={`h-7 w-7 ${selected ? 'ring-2 ring-paper ring-offset-2 ring-offset-ink' : ''}`}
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
              <span className="bg-paper" style={{ width: dot, height: dot }} />
            </button>
          )
        })}
      </div>
      <div className="ml-auto flex items-center gap-1 text-sm text-paper-dim">
        <button onClick={onUndo} disabled={!canUndo} className="px-1 hover:text-paper disabled:opacity-30">
          [undo]
        </button>
        <button onClick={onRedo} disabled={!canRedo} className="px-1 hover:text-paper disabled:opacity-30">
          [redo]
        </button>
        <label title="Trace over an image" className="cursor-pointer px-1 hover:text-paper">
          [trace]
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
          className="px-1 hover:text-paper"
        >
          [clear]
        </button>
      </div>
    </div>
  )
}
