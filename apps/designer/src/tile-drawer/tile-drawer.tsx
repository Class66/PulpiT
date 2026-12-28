import clsx from 'clsx'
import {
  memo,
  useEffect,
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
import { HeaderButton } from '@pulpit/layout/ui/header-button/header-button.tsx'
import styles from './tile-drawer.module.css'

const KEYBOARD_STEP = 16

const PRESET_NAMES = Object.keys(tilePresets) as TilePresetName[]

type TileDrawerProps = {
  open: boolean
  // Called by the strip left when the drawer is collapsed.
  onOpen: () => void
  onTilePointerDown: (
    preset: TilePresetName,
    event: ReactPointerEvent<HTMLElement>
  ) => void
}

// The catalogue of presets; dragging one out never removes it. Memoized: the
// editor renders on every change of the drop target, the drawer does not change.
export const TileDrawer = memo(function TileDrawer({
  open,
  onOpen,
  onTilePointerDown
}: TileDrawerProps): ReactElement {
  const [width, setWidth] = useState<number | null>(null)
  const [resizing, setResizing] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; width: number } | null>(null)
  const separatorRef = useRef<HTMLDivElement>(null)
  // Set by the strip only, so opening with the top bar button keeps its focus.
  const isOpenedByStrip = useRef(false)

  // The strip button is gone once the drawer is open: the focus moves to the strip left.
  useEffect(() => {
    if (open && isOpenedByStrip.current) {
      isOpenedByStrip.current = false
      separatorRef.current?.focus()
    }
  }, [open])

  const openFromStrip = (): void => {
    isOpenedByStrip.current = true
    onOpen()
  }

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

  // Collapsed to the strip, not unmounted, so the chosen width survives it.
  if (!open) {
    return (
      <aside
        className={clsx(styles.drawer, styles.collapsed)}
        aria-label="Tiles"
      >
        <div className={styles.strip}>
          <HeaderButton
            variant="bare"
            aria-label="Show tiles"
            aria-expanded={false}
            onClick={openFromStrip}
          >
            <span className={styles.grip} />
          </HeaderButton>
        </div>
      </aside>
    )
  }

  return (
    <aside className={styles.drawer} aria-label="Tiles">
      <div
        className={clsx(
          styles.strip,
          styles.resize,
          resizing && styles.resizing
        )}
        ref={separatorRef}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize tiles"
        tabIndex={0}
        onPointerDown={startResize}
        onPointerMove={moveResize}
        onPointerUp={endResize}
        onPointerCancel={endResize}
        onKeyDown={resizeByKey}
      >
        <span className={styles.grip} />
      </div>
      <div
        ref={listRef}
        className={styles.list}
        style={width === null ? undefined : { width }}
      >
        {PRESET_NAMES.map(name => (
          <figure
            key={name}
            className={styles.item}
            aria-label={name}
            title={name}
          >
            <div
              className={styles.handle}
              onPointerDown={event => onTilePointerDown(name, event)}
            >
              <Tile layers={tilePresets[name]} />
            </div>
          </figure>
        ))}
      </div>
    </aside>
  )
})
