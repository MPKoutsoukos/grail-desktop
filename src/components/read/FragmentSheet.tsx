import { useState } from 'react'
import type { Note } from '../../types'
import { Sheet, SheetItem } from '../../ui/primitives'
import { Icon } from '../../ui/icons'
import { chapterLabel } from './chapterLabel'

/**
 * A fragment's actions as a bottom sheet. Used for press-and-hold on touch screens, and for
 * right-click where the native context menu isn't available (the web build).
 */
export function FragmentSheet({
  note,
  atTop,
  atBottom,
  onClose,
  onEdit,
  onUp,
  onDown,
  onRemove,
  onDelete,
  onMakeLoose,
}: {
  note?: Note
  atTop: boolean
  atBottom: boolean
  onClose: () => void
  onEdit: () => void
  onUp: () => void
  onDown: () => void
  onRemove: () => void
  onDelete?: () => void
  onMakeLoose?: () => void
}) {
  // "Take out of the read" first asks whether to make it a loose note or set it aside.
  const [takingOut, setTakingOut] = useState(false)
  return (
    <Sheet open={!!note} onClose={onClose} label="Fragment actions">
      {note && <p className="truncate px-4 pb-2 text-xs text-paper-dimmer">{chapterLabel(note)}</p>}
      {takingOut ? (
        <>
          <p className="px-4 pb-2 text-sm leading-relaxed text-paper-dim">
            Make it a loose note to keep it one click away in Contents — or set it aside; you can bring it
            back any time.
          </p>
          <SheetItem icon={<Icon.pen />} label="Make it a loose note" onClick={() => onMakeLoose?.()} />
          <SheetItem icon={<Icon.close />} label="Set aside" onClick={onRemove} danger />
          <SheetItem icon={<Icon.back />} label="Back" onClick={() => setTakingOut(false)} />
        </>
      ) : (
        <>
          <SheetItem icon={<Icon.pen />} label="Edit" onClick={onEdit} />
          <SheetItem icon={<Icon.chevronUp />} label="Move up" onClick={onUp} disabled={atTop} />
          <SheetItem icon={<Icon.chevronDown />} label="Move down" onClick={onDown} disabled={atBottom} />
          <SheetItem
            icon={<Icon.close />}
            label="Take out of the read"
            onClick={onMakeLoose ? () => setTakingOut(true) : onRemove}
          />
          {onDelete && (
            <SheetItem
              icon={<Icon.trash />}
              label="Delete"
              hint="Moves to #deleted: search #deleted to find it again"
              onClick={onDelete}
              danger
            />
          )}
        </>
      )}
    </Sheet>
  )
}
