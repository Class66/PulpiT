import type { ReactElement } from 'react'
import { TILE_SIZE, buttonHitArea } from './hit-areas.ts'
import {
  resolveTileFiles,
  type TileLayers,
  type TileOptions,
  type TileProps
} from './layers.ts'
import { tileImageUrl } from './tile-images.ts'
import styles from './tile.module.css'

function percent(value: number): string {
  return `${(value / TILE_SIZE) * 100}%`
}

// Stateless: pressed, states and colours come from the parent.
export function Tile<L extends TileLayers>(props: TileProps<L>): ReactElement {
  const options: TileOptions = props
  const {
    clickable = false,
    pressed = false,
    onPress,
    buttonLabel = 'Button'
  } = options
  const area = clickable ? buttonHitArea(options.layers) : undefined

  return (
    <div className={styles.tile}>
      {resolveTileFiles(options).map(({ layer, path }) => (
        <img
          key={layer}
          className={styles.layer}
          src={tileImageUrl(path)}
          alt=""
          draggable={false}
        />
      ))}
      {area && (
        <button
          type="button"
          className={styles.button}
          style={{
            left: percent(area.cx - area.r),
            top: percent(area.cy - area.r),
            width: percent(area.r * 2),
            height: percent(area.r * 2)
          }}
          aria-label={buttonLabel}
          aria-pressed={pressed}
          onClick={() => onPress?.()}
        />
      )}
    </div>
  )
}
