import { memo } from 'react'
import { Ellipse, Line, Rect } from 'react-konva'
import type { SceneElement } from '@grail/core'

/**
 * One scene element as a Konva shape. Memoised so that while a stroke is being drawn (only the
 * draft changes), the finished shapes don't all re-render on every pointer move.
 */
export const SceneShape = memo(function SceneShape({ element }: { element: SceneElement }) {
  const stroke = {
    stroke: element.stroke,
    strokeWidth: element.strokeWidth,
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  }
  switch (element.tool) {
    case 'pen':
      return <Line points={element.points} tension={0.4} {...stroke} />
    case 'eraser':
      // Cuts through the stroke layer, so the background shows through.
      return (
        <Line points={element.points} tension={0.4} {...stroke} globalCompositeOperation="destination-out" />
      )
    case 'line':
      return <Line points={element.points} {...stroke} />
    case 'rect':
      return <Rect x={element.x} y={element.y} width={element.width} height={element.height} {...stroke} />
    case 'ellipse': {
      const width = element.width ?? 0
      const height = element.height ?? 0
      return (
        <Ellipse
          x={(element.x ?? 0) + width / 2}
          y={(element.y ?? 0) + height / 2}
          radiusX={Math.abs(width / 2)}
          radiusY={Math.abs(height / 2)}
          {...stroke}
        />
      )
    }
  }
})
