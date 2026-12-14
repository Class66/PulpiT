import { describe, expect, it } from 'vitest'
import { buttonHitArea } from '../tile/hit-areas.ts'
import {
  resolveTileFiles,
  type TileLayers,
  type TileProps
} from '../tile/layers.ts'
import { resourceTileFiles } from '../tile/resource-tile-files.ts'
import { tilePresets } from './tile-presets.ts'

const ALL_PATHS = new Set(
  Object.entries(resourceTileFiles).flatMap(([dir, files]) =>
    files.map(file => `${dir}/${file}`)
  )
)
const PRESETS = Object.entries(tilePresets) as [string, TileLayers][]

describe('tilePresets', () => {
  it('use existing graphics in every state, colour and pressed variant', () => {
    const missing = PRESETS.flatMap(([name, layers]) =>
      [false, true].flatMap(pressed =>
        resolveTileFiles({
          layers,
          routeDiagonalState: 'set-2',
          routeStraightState: 'busy',
          pressed
        })
          .map(({ path }) => path)
          .filter(path => !ALL_PATHS.has(path))
          .map(path => `${name}: ${path}`)
      )
    )
    expect(missing).toEqual([])
  })

  it('have a hit area for every button', () => {
    const withoutArea = PRESETS.filter(
      ([, layers]) =>
        (layers.button ?? layers.signalShunting) && !buttonHitArea(layers)
    ).map(([name]) => name)
    expect(withoutArea).toEqual([])
  })

  it('diagonalTopLeftOffSignalShuntingBottomLeftTeal draws the teal background, diagonal route and signal', () => {
    const layers = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeftTeal
    expect(
      resolveTileFiles({
        layers,
        routeDiagonalState: 'set',
        signalShuntingColor: 'white',
        pressed: true
      }).map(({ path }) => path)
    ).toEqual([
      'assets/tiles/background/tile-teal.png',
      'assets/tiles/route-diagonal-top-left-set.png',
      'assets/tiles/signal-shunting/signal-shunting-diagonal-bottom-left-white-pressed.png'
    ])
    expect(buttonHitArea(layers)).toEqual({ cx: 40, cy: 85, r: 15 })
  })
})

// Checked by `npm run typecheck`: props of each preset are narrowed to its layers.
const horizontal = tilePresets.horizontalOffSignalShuntingTopRight
const diagonal = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeftTeal

export const presetProps = [
  {
    layers: horizontal,
    routeStraightState: 'set',
    signalShuntingColor: 'white',
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof horizontal>,
  {
    layers: horizontal,
    // @ts-expect-error no diagonal route
    routeDiagonalState: 'set'
  } satisfies TileProps<typeof horizontal>,
  {
    layers: diagonal,
    routeDiagonalState: 'set',
    signalShuntingColor: 'white',
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof diagonal>,
  {
    layers: diagonal,
    // @ts-expect-error no straight route
    routeStraightState: 'set'
  } satisfies TileProps<typeof diagonal>
]
