import {
  memo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement
} from 'react'
import {
  tilePresets,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Tile } from '@pulpit/layout/tile/tile.tsx'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import styles from './tile-drawer.module.css'

const KEYBOARD_STEP = 16

const PRESET_NAMES = Object.keys(tilePresets) as TilePresetName[]

type TileDrawerProps = {
  onTilePointerDown: (
    preset: TilePresetName,
    event: ReactPointerEvent<HTMLElement>
  ) => void
}

// The catalogue of presets; dragging one out never removes it. Memoized: the
// editor renders on every change of the drop target, the drawer does not change.
export const TileDrawer = memo(function TileDrawer({
  onTilePointerDown
}: TileDrawerProps): ReactElement {
  const [open, setOpen] = useState(true)
  const [width, setWidth] = useState<number | null>(null)
  const [resizing, setResizing] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; width: number } | null>(null)

  // The CSS min/max (tokens) are the single source of the limits.
  const clamp = (value: number): number => {
    const list = listRef.current
    if (!list) {
      return value
    }
    const style = getComputedStyle(list)
    const min = parseFloat(style.minWidth) || 0
    const max = parseFloat(style.maxWidth) || Infinity
    return Math.min(max, Math.max(min, value))
  }

  const startResize = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const list = listRef.current
    if (!list || event.button !== 0) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, width: list.offsetWidth }
    setResizing(true)
  }

  const moveResize = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!drag.current) {
      return
    }
    // The drawer is anchored to the right, so dragging left widens it.
    setWidth(clamp(drag.current.width + drag.current.x - event.clientX))
  }

  const endResize = (): void => {
    drag.current = null
    setResizing(false)
  }

  const resizeByKey = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const direction =
      event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowRight' ? -1 : 0
    const list = listRef.current
    if (direction === 0 || !list) {
      return
    }
    event.preventDefault()
    setWidth(clamp(list.offsetWidth + direction * KEYBOARD_STEP))
  }

  return (
    <aside className={styles.drawer} aria-label="Tiles">
      <Button aria-expanded={open} onClick={() => setOpen(current => !current)}>
        {open ? 'Hide tiles' : 'Tiles'}
      </Button>
      {open && (
        <div
          className={`${styles.resize} ${resizing ? styles.resizing : ''}`}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize tiles"
          tabIndex={0}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
          onKeyDown={resizeByKey}
        />
      )}
      {open && (
        <div
          ref={listRef}
          className={styles.list}
          style={width === null ? undefined : { width }}
        >
          {PRESET_NAMES.map(name => (
            <figure key={name} className={styles.item}>
              <div
                className={styles.handle}
                onPointerDown={event => onTilePointerDown(name, event)}
              >
                <Tile layers={tilePresets[name]} />
              </div>
              <figcaption className={styles.name}>{name}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </aside>
  )
})
