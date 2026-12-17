import {
  memo,
  useState,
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

  return (
    <aside className={styles.drawer} aria-label="Tiles">
      <Button aria-expanded={open} onClick={() => setOpen(current => !current)}>
        {open ? 'Hide tiles' : 'Tiles'}
      </Button>
      {open && (
        <div className={styles.list}>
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
