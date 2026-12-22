import { describe, expect, it } from 'vitest'
import {
  addColumn,
  createDesk,
  moveTile,
  placeTile,
  removeColumn,
  removeRow,
  removeTile,
  setBackground,
  setSymbol,
  type DeskLayout
} from '../desk-layout/desk-layout.ts'
import type { TilePresetName } from '../tile-presets/tile-presets.ts'
import { addRoute, emptyRoutes, type RouteKind } from './desk-routes.ts'
import { withRouteSignals } from './route-recording.ts'
import { routesAfterDeskChange } from './routes-after-desk-change.ts'

const TURNOUT =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'

function deskOf(...rows: TilePresetName[][]): DeskLayout {
  let desk = createDesk(Math.max(...rows.map(row => row.length)), rows.length)
  for (const [row, presets] of rows.entries()) {
    for (const [column, preset] of presets.entries()) {
      desk = placeTile(desk, { column, row }, preset)
    }
  }
  return desk
}

// Row 0 is empty at column 0; the route runs along row 1: main signal, track, turnout, track, main signal.
const ROW_1: TilePresetName[] = [
  'horizontalSignalMainBottomLeft',
  'horizontalOff',
  TURNOUT,
  'horizontalOff',
  'horizontalSignalMainBottomLeft'
]
const DESK = deskOf(['blankGray'], ROW_1)

function routeAlong(
  layout: DeskLayout,
  name: string,
  row: number,
  columns: number[],
  kind: RouteKind = 'train'
) {
  const tiles = columns.map(column =>
    column === 2
      ? { column, row, points: 'horizontal' as const }
      : { column, row }
  )
  return { name, kind, tiles: withRouteSignals(layout, tiles, kind) }
}

const ROUTE = routeAlong(DESK, 'A - Tm1', 1, [0, 1, 2, 3, 4])
const ROUTES = addRoute(emptyRoutes(), ROUTE)

describe('routesAfterDeskChange', () => {
  it('is the same list when there are no routes', () => {
    const none = emptyRoutes()
    const result = routesAfterDeskChange(
      none,
      removeTile(DESK, { column: 0, row: 1 })
    )
    expect(result.broken).toEqual([])
    expect(result.routes).toBe(none)
  })

  it.each([
    [
      'a background change',
      (d: DeskLayout) =>
        setBackground(d, { column: 1, row: 1 }, 'blankTealReal')
    ],
    ['a symbol', (d: DeskLayout) => setSymbol(d, { column: 1, row: 1 }, 'X1')],
    [
      'a tile placed elsewhere',
      (d: DeskLayout) => placeTile(d, { column: 3, row: 0 }, 'horizontal')
    ],
    ['a column added at the end', (d: DeskLayout) => addColumn(d)],
    [
      'a tile removed from outside the route',
      (d: DeskLayout) => removeTile(d, { column: 0, row: 0 })
    ]
  ])('keeps the routes after %s, as the same list', (_name, change) => {
    const result = routesAfterDeskChange(ROUTES, change(DESK))
    expect(result.broken).toEqual([])
    expect(result.routes).toBe(ROUTES)
  })

  it.each([
    ['a tile removed', removeTile(DESK, { column: 1, row: 1 })],
    [
      'a tile moved away',
      moveTile(DESK, { column: 3, row: 1 }, { column: 3, row: 0 })
    ],
    [
      'a tile replaced by one without a route',
      placeTile(DESK, { column: 1, row: 1 }, 'blankGray')
    ],
    [
      'a turnout replaced by a plain track',
      placeTile(DESK, { column: 2, row: 1 }, 'horizontalOff')
    ],
    [
      'a main signal replaced by a track',
      placeTile(DESK, { column: 4, row: 1 }, 'horizontalOff')
    ]
  ])('breaks the route after %s', (_name, next) => {
    const result = routesAfterDeskChange(ROUTES, next)
    expect(result.broken).toEqual(['A - Tm1'])
    expect(result.routes.routes).toEqual([])
  })

  it('breaks a route whose signal would no longer light up', () => {
    // A main signal on the other side of the track does not face a left-to-right route.
    const next = placeTile(
      DESK,
      { column: 4, row: 1 },
      'horizontalSignalMainTopRight'
    )
    expect(routesAfterDeskChange(ROUTES, next).broken).toEqual(['A - Tm1'])
  })

  it('keeps the other routes when one breaks', () => {
    const other = routeAlong(DESK, 'B', 1, [0, 1])
    const routes = addRoute(ROUTES, other)
    const next = placeTile(DESK, { column: 3, row: 1 }, 'blankGray')
    const result = routesAfterDeskChange(routes, next)
    expect(result.broken).toEqual(['A - Tm1'])
    expect(result.routes.routes).toEqual([other])
  })

  describe('a column or row taken out', () => {
    it('moves a route that lies after the column along with its tiles', () => {
      const next = removeColumn(DESK, 0)
      // The route started in column 0, so it breaks. A route in columns 1-4 follows its tiles.
      const shorter = routeAlong(DESK, 'B', 1, [1, 2, 3, 4])
      const result = routesAfterDeskChange(
        addRoute(emptyRoutes(), shorter),
        next,
        { axis: 'column', index: 0 }
      )
      expect(result.broken).toEqual([])
      expect(result.routes.routes[0]?.tiles.map(t => t.column)).toEqual([
        0, 1, 2, 3
      ])
    })

    it('breaks a route with a tile in the removed column', () => {
      const next = removeColumn(DESK, 2)
      const result = routesAfterDeskChange(ROUTES, next, {
        axis: 'column',
        index: 2
      })
      expect(result.broken).toEqual(['A - Tm1'])
    })

    it('breaks all the routes when one of them has a tile in the removed column', () => {
      const other = routeAlong(DESK, 'B', 1, [1, 2, 3, 4])
      const routes = addRoute(ROUTES, other)
      // Column 0 holds a tile of the first route only.
      const result = routesAfterDeskChange(routes, removeColumn(DESK, 0), {
        axis: 'column',
        index: 0
      })
      expect(result.broken).toEqual(['A - Tm1', 'B'])
      expect(result.isEveryRouteDropped).toBe(true)
      expect(result.routes.routes).toEqual([])
    })

    it('leaves the columns before the removed one', () => {
      const next = removeColumn(deskOf(['blankGray'], ROW_1, ['blankGray']), 4)
      const left = routeAlong(DESK, 'B', 1, [0, 1, 2, 3])
      const result = routesAfterDeskChange(
        addRoute(emptyRoutes(), left),
        next,
        {
          axis: 'column',
          index: 4
        }
      )
      expect(result.broken).toEqual([])
      expect(result.routes.routes[0]?.tiles.map(t => t.column)).toEqual([
        0, 1, 2, 3
      ])
    })

    it('moves a route up when a row above it is removed', () => {
      const next = removeRow(DESK, 0)
      const result = routesAfterDeskChange(ROUTES, next, {
        axis: 'row',
        index: 0
      })
      expect(result.broken).toEqual([])
      expect(result.routes.routes[0]?.tiles.every(t => t.row === 0)).toBe(true)
    })

    it('breaks a route in the removed row', () => {
      const next = removeRow(DESK, 1)
      const result = routesAfterDeskChange(ROUTES, next, {
        axis: 'row',
        index: 1
      })
      expect(result.broken).toEqual(['A - Tm1'])
    })

    it('keeps all the routes when the removed row holds no route tile', () => {
      const tall = deskOf(['blankGray'], ROW_1, ['blankGray'])
      const result = routesAfterDeskChange(ROUTES, removeRow(tall, 2), {
        axis: 'row',
        index: 2
      })
      expect(result.broken).toEqual([])
      expect(result.isEveryRouteDropped).toBe(false)
      expect(result.routes.routes).toHaveLength(1)
    })
  })
})
