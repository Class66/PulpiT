import { describe, expect, it } from 'vitest'
import type { TileLayers, TileProps } from './layers.ts'

// Checked by `npm run typecheck`: each @ts-expect-error must hit a real error.
const shunting = {
  routeStraight: 'route-horizontal-off.png',
  signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
} as const
const diagonal = {
  routeDiagonal: 'route-diagonal-top-left-off.png',
  signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
} as const
const diagonalOnly = {
  routeDiagonal: 'route-diagonal-top-left-off.png'
} as const
const diagonalFromOtherCorner = {
  routeDiagonal: 'route-diagonal-top-right-off.png',
  signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
} as const
const plain = { routeStraight: 'route-horizontal.png' } as const
const withButton = {
  routeStraight: 'route-horizontal-off.png',
  button: 'button-horizontal-green-top-left.png'
} as const
const release = {
  background: 'tile-teal-real.png',
  buttonRelease: 'button-release.png'
} as const
const substitute = {
  buttonSignalSubstitute: 'button-signal-substitute.png'
} as const
const counter = { counter: 'counter.png' } as const
const plus = { plus: 'plus-diagonal-top-right.png' } as const

const allowedNewLayers = [
  {
    layers: release,
    pressed: true,
    clickable: true,
    onPress: () => {},
    buttonLabel: 'Release'
  } satisfies TileProps<typeof release>,
  {
    layers: substitute,
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof substitute>,
  { layers: counter } satisfies TileProps<typeof counter>,
  { layers: plus } satisfies TileProps<typeof plus>
]

const allowed: TileProps<typeof shunting>[] = [
  {
    layers: shunting,
    routeStraightState: 'locked',
    signalShuntingColor: 'white',
    pressed: true,
    clickable: true,
    onPress: () => {},
    buttonLabel: 'Button'
  }
]

const allowedDiagonal: TileProps<typeof diagonal> = {
  layers: diagonal,
  routeDiagonalState: 'locked',
  signalShuntingColor: 'white',
  pressed: true,
  clickable: true
}

const withSymbols = [
  { layers: plain, symbol: 'Zw12' } satisfies TileProps<typeof plain>,
  {
    layers: withButton,
    symbol: 'A',
    pressed: true
  } satisfies TileProps<typeof withButton>,
  { layers: diagonal, symbol: 'Tm1bc' } satisfies TileProps<typeof diagonal>,
  { layers: release, symbol: 'Zw' } satisfies TileProps<typeof release>,
  { layers: substitute, symbol: 'S1' } satisfies TileProps<typeof substitute>
]

const wide: TileProps<TileLayers> = {
  layers: plain,
  symbol: 'Tm1',
  routeStraightState: 'locked',
  routeDiagonalState: 'busy',
  signalMainColor: 'green',
  signalRepeaterColor: 'orange',
  signalShuntingColor: 'white',
  pressed: true,
  clickable: true
}

const rejected = [
  {
    layers: diagonal,
    // @ts-expect-error no straight route
    routeStraightState: 'locked'
  } satisfies TileProps<typeof diagonal>,
  {
    layers: diagonal,
    // @ts-expect-error no signal-main layer
    signalMainColor: 'green'
  } satisfies TileProps<typeof diagonal>,
  {
    layers: shunting,
    // @ts-expect-error no signal-main layer
    signalMainColor: 'green'
  } satisfies TileProps<typeof shunting>,
  {
    layers: shunting,
    // @ts-expect-error no diagonal route
    routeDiagonalState: 'locked'
  } satisfies TileProps<typeof shunting>,
  {
    layers: shunting,
    // @ts-expect-error a shunting signal is never red
    signalShuntingColor: 'red'
  } satisfies TileProps<typeof shunting>,
  {
    layers: plain,
    // @ts-expect-error route-horizontal.png has no states
    routeStraightState: 'locked'
  } satisfies TileProps<typeof plain>,
  {
    layers: plain,
    // @ts-expect-error no button on this tile
    pressed: true
  } satisfies TileProps<typeof plain>,
  {
    layers: plain,
    // @ts-expect-error no button on this tile
    onPress: () => {}
  } satisfies TileProps<typeof plain>,
  {
    layers: withButton,
    // @ts-expect-error no shunting signal on this tile
    signalShuntingColor: 'blue'
  } satisfies TileProps<typeof withButton>,
  {
    layers: counter,
    // @ts-expect-error a counter has no button
    pressed: true
  } satisfies TileProps<typeof counter>,
  {
    layers: release,
    // @ts-expect-error no straight route on this tile
    routeStraightState: 'set'
  } satisfies TileProps<typeof release>,
  {
    layers: plus,
    // @ts-expect-error a plus mark has no button
    clickable: true
  } satisfies TileProps<typeof plus>,
  {
    layers: plus,
    // @ts-expect-error a plus mark has no state
    routeDiagonalState: 'set'
  } satisfies TileProps<typeof plus>,
  {
    layers: diagonalOnly,
    // @ts-expect-error a symbol needs a straight route or a corner shunting signal
    symbol: 'A'
  } satisfies TileProps<typeof diagonalOnly>,
  {
    layers: diagonalFromOtherCorner,
    // @ts-expect-error the shunting signal fills the free corner
    symbol: 'A'
  } satisfies TileProps<typeof diagonalFromOtherCorner>
]

const badLayers = [
  {
    // @ts-expect-error state variants are chosen by props
    routeStraight: 'route-horizontal-locked.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error pressed variants are chosen by props
    button: 'button-horizontal-green-top-left-pressed.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error a bumper is not a straight route
    routeStraight: 'bumper-left.png'
  } satisfies TileLayers,
  {
    button: 'button-horizontal-green-top-left.png',
    // @ts-expect-error at most one button per tile
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error the locked variant is chosen by pressed
    buttonRelease: 'button-release-locked.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error pressed variants are chosen by props
    buttonSignalSubstitute: 'button-signal-substitute-pressed.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error a route is not a counter
    counter: 'route-horizontal.png'
  } satisfies TileLayers,
  {
    // @ts-expect-error a counter is not a plus mark
    plus: 'counter.png'
  } satisfies TileLayers
]

// The new layers mix with any other layer, as long as the tile keeps one button.
const mixed = [
  {
    routeStraight: 'route-horizontal.png',
    signalMain: 'signal-main-horizontal-top-right-red.png',
    buttonRelease: 'button-release.png'
  },
  {
    routeStraight: 'route-horizontal-off.png',
    buttonSignalSubstitute: 'button-signal-substitute.png'
  },
  {
    bumper: 'bumper-left.png',
    counter: 'counter.png',
    button: 'button-horizontal-green-top-left.png'
  }
] satisfies TileLayers[]

const twoButtons = [
  {
    buttonSignalSubstitute: 'button-signal-substitute.png',
    // @ts-expect-error at most one button per tile
    button: 'button-horizontal-green-top-left.png'
  } satisfies TileLayers,
  {
    buttonRelease: 'button-release.png',
    // @ts-expect-error at most one button per tile
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  } satisfies TileLayers,
  {
    buttonRelease: 'button-release.png',
    // @ts-expect-error at most one button per tile
    buttonSignalSubstitute: 'button-signal-substitute.png'
  } satisfies TileLayers
]

describe('TileProps', () => {
  it('is checked at compile time', () => {
    expect([
      allowed,
      allowedDiagonal,
      wide,
      rejected,
      badLayers,
      allowedNewLayers,
      mixed,
      twoButtons,
      withSymbols
    ]).toHaveLength(9)
  })
})
