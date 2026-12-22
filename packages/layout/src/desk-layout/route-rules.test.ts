import { describe, expect, it } from 'vitest'
import type { TilePresetName } from '../tile-presets/tile-presets.ts'
import { createDesk, placeTile, type DeskLayout } from './desk-layout.ts'
import type { DeskRoute, RouteTile } from './desk-routes.ts'
import { checkDeskRules } from './desk-rules.ts'
import { checkRouteRules } from './route-rules.ts'

const TRACK: TilePresetName = 'horizontalOff'
const STATIC_TRACK: TilePresetName = 'horizontal'
const SIGNAL: TilePresetName = 'horizontalOffSignalMainTopLeft'
const H_TURNOUT: TilePresetName =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'
const V_TURNOUT: TilePresetName =
  'verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft'

// Tiles in row 0, columns 0, 1, 2 …, and one route over them.
function desk(presets: TilePresetName[], tiles: RouteTile[]): DeskLayout {
  let layout = createDesk(6, 2)
  for (const [column, preset] of presets.entries()) {
    layout = placeTile(layout, { column, row: 0 }, preset)
  }
  const route: DeskRoute = { name: 'A', tiles }
  return { ...layout, routes: [route] }
}

describe('checkRouteRules', () => {
  it('accepts a desk without routes', () => {
    expect(checkRouteRules(createDesk(3, 3))).toEqual([])
  })

  it('accepts a route that fits its tiles', () => {
    expect(
      checkRouteRules(
        desk(
          [SIGNAL, TRACK, H_TURNOUT, V_TURNOUT],
          [
            { column: 0, row: 0, signal: 'green' },
            { column: 1, row: 0 },
            { column: 2, row: 0, route: 'diagonal' },
            { column: 3, row: 0, route: 'vertical' }
          ]
        )
      )
    ).toEqual([])
  })

  it('reports a route without tiles', () => {
    expect(checkRouteRules(desk([], []))).toEqual([
      'Route "A": it has no tiles'
    ])
  })

  it.each([
    ['an empty cell', [], { column: 0, row: 0 }],
    ['a route without states', [STATIC_TRACK], { column: 0, row: 0 }]
  ])('reports %s', (_, presets: TilePresetName[], tile: RouteTile) => {
    expect(checkRouteRules(desk(presets, [tile]))).toEqual([
      'Route "A", A1: there is no tile with a route that can be locked'
    ])
  })

  it('reports a turnout route on a tile that is not a turnout', () => {
    expect(
      checkRouteRules(
        desk([TRACK], [{ column: 0, row: 0, route: 'horizontal' }])
      )
    ).toEqual(['Route "A", A1: only a turnout has a route set'])
  })

  it.each([
    [H_TURNOUT, undefined, 'horizontal or diagonal'],
    [H_TURNOUT, 'vertical', 'horizontal or diagonal'],
    [V_TURNOUT, 'horizontal', 'vertical or diagonal']
  ] as const)('reports %s locked with route %s', (preset, route, allowed) => {
    expect(
      checkRouteRules(desk([preset], [{ column: 0, row: 0, route }]))
    ).toEqual([`Route "A", A1: a turnout needs its route set, ${allowed}`])
  })

  it('reports a main signal without a signal, and a signal without a main signal', () => {
    expect(
      checkRouteRules(
        desk(
          [SIGNAL, TRACK],
          [
            { column: 0, row: 0 },
            { column: 1, row: 0, signal: 'green' }
          ]
        )
      )
    ).toEqual([
      'Route "A", A1: a main signal needs signal green',
      'Route "A", B1: only a tile with a main signal has a signal'
    ])
  })

  it('is part of checkDeskRules', () => {
    expect(checkDeskRules(desk([], []))).toContain('Route "A": it has no tiles')
  })
})
