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
const plain = { routeStraight: 'route-horizontal.png' } as const
const withButton = {
  routeStraight: 'route-horizontal-off.png',
  button: 'button-horizontal-green-top-left.png'
} as const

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

const wide: TileProps<TileLayers> = {
  layers: plain,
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
  } satisfies TileProps<typeof withButton>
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
  } satisfies TileLayers
]

describe('TileProps', () => {
  it('is checked at compile time', () => {
    expect([allowed, allowedDiagonal, wide, rejected, badLayers]).toHaveLength(
      5
    )
  })
})
