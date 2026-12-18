import { describe, expect, it } from 'vitest'
import type { TileLayers } from './layers.ts'
import { symbolPlacement } from './symbol-placement.ts'

const ABOVE_ROUTE = { x: 62.5, y: 42, rotate: 0, anchor: 'middle' }
const BELOW_ROUTE = { x: 62.5, y: 83, rotate: 0, anchor: 'middle' }
const LEFT_OF_ROUTE = { x: 42, y: 62.5, rotate: -90, anchor: 'middle' }
const RIGHT_OF_ROUTE = { x: 83, y: 62.5, rotate: -90, anchor: 'middle' }

describe('symbolPlacement', () => {
  describe('horizontal route without a button', () => {
    it('is just above the route, in the middle', () => {
      expect(
        symbolPlacement({ routeStraight: 'route-horizontal.png' })
      ).toEqual(ABOVE_ROUTE)
    })

    it.each<TileLayers>([
      {
        routeStraight: 'route-horizontal.png',
        signalMain: 'signal-main-horizontal-top-right-red.png'
      },
      {
        routeStraight: 'route-horizontal-off.png',
        signalShunting: 'signal-shunting-horizontal-top-left-blue.png'
      },
      {
        routeStraight: 'route-horizontal-off.png',
        routeDiagonal: 'route-diagonal-horizontal-top-left-off.png'
      },
      {
        routeStraight: 'route-horizontal.png',
        buttonRelease: 'button-release.png'
      }
    ])('is just below the route when the top is taken: %o', layers => {
      expect(symbolPlacement(layers)).toEqual(BELOW_ROUTE)
    })

    it('stays above when the signal is at the bottom', () => {
      expect(
        symbolPlacement({
          routeStraight: 'route-horizontal.png',
          signalMain: 'signal-main-horizontal-bottom-left-red.png'
        })
      ).toEqual(ABOVE_ROUTE)
    })

    it('stays above when both sides are taken', () => {
      expect(
        symbolPlacement({
          routeStraight: 'route-horizontal.png',
          signalMain: 'signal-main-horizontal-top-left-red.png',
          signalRepeater: 'signal-repeater-horizontal-bottom-left-orange.png'
        })
      ).toEqual(ABOVE_ROUTE)
    })

    it('ignores a plus mark', () => {
      expect(
        symbolPlacement({
          routeStraight: 'route-horizontal-off.png',
          plus: 'plus-horizontal-top-left.png'
        })
      ).toEqual(ABOVE_ROUTE)
      expect(
        symbolPlacement({
          routeStraight: 'route-horizontal-off.png',
          plus: 'plus-horizontal-bottom-left.png'
        })
      ).toEqual(ABOVE_ROUTE)
    })
  })

  describe('horizontal route with a button', () => {
    it.each([
      ['button-horizontal-black-top-left.png', 43, 35, 'start'],
      ['button-horizontal-green-bottom-left.png', 43, 89, 'start'],
      ['button-horizontal-white-top-right.png', 83, 35, 'end'],
      ['button-horizontal-black-bottom-right.png', 83, 89, 'end']
    ] as const)(
      'is level with %s, on the side with more room',
      (button, x, y, anchor) => {
        expect(
          symbolPlacement({
            routeStraight: 'route-horizontal-off.png',
            routeDiagonal: 'route-diagonal-horizontal-top-left-off.png',
            button
          })
        ).toEqual({ x, y, rotate: 0, anchor })
      }
    )
  })

  describe('vertical route without a button', () => {
    it('reads upwards, just left of the route, in the middle', () => {
      expect(symbolPlacement({ routeStraight: 'route-vertical.png' })).toEqual(
        LEFT_OF_ROUTE
      )
    })

    it('is just right of the route when the left is taken', () => {
      expect(
        symbolPlacement({
          routeStraight: 'route-vertical-off.png',
          routeDiagonal: 'route-diagonal-vertical-top-left-off.png'
        })
      ).toEqual(RIGHT_OF_ROUTE)
    })
  })

  describe('vertical route with a button', () => {
    it.each([
      ['button-vertical-black-top-left.png', 35, 42, 'end'],
      ['button-vertical-green-top-right.png', 90, 42, 'end'],
      ['button-vertical-white-bottom-left.png', 35, 82, 'start'],
      ['button-vertical-black-bottom-right.png', 90, 82, 'start']
    ] as const)(
      'reads upwards in the column of %s, below or above it',
      (button, x, y, anchor) => {
        expect(
          symbolPlacement({ routeStraight: 'route-vertical-off.png', button })
        ).toEqual({ x, y, rotate: -90, anchor })
      }
    )
  })

  it.each<TileLayers>([
    { background: 'tile-teal-real.png' },
    { routeDiagonal: 'route-diagonal-top-left-off.png' },
    { bumper: 'bumper-left.png' },
    { counter: 'counter.png' },
    { buttonSignalSubstitute: 'button-signal-substitute.png' }
  ])('has no place without a straight route: %o', layers => {
    expect(symbolPlacement(layers)).toBeUndefined()
  })
})
