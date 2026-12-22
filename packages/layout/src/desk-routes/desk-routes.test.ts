import { describe, expect, it } from 'vitest'
import { createDesk, placeTile, type Cell } from '../desk-layout/desk-layout.ts'
import type { TilePresetName } from '../tile-presets/tile-presets.ts'
import {
  addRoute,
  emptyRoutes,
  isRouteNameTaken,
  isValidRouteName,
  MAX_ROUTE_NAME_LENGTH,
  parseDeskRoutes,
  removeRoute,
  renameRoute,
  type DeskRoute,
  type DeskRoutes,
  type DeskRoutesFile
} from './desk-routes.ts'

const HORIZONTAL_TURNOUT =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'
const VERTICAL_TURNOUT =
  'verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft'

// Row 0: main signal, shunting signal, horizontal turnout, plain straight route.
// Row 1: vertical turnout, background only (no route).
const PLACED: [Cell, TilePresetName][] = [
  [{ column: 0, row: 0 }, 'horizontalSignalMainBottomLeft'],
  [{ column: 1, row: 0 }, 'horizontalSignalShuntingBottomLeft'],
  [{ column: 2, row: 0 }, HORIZONTAL_TURNOUT],
  [{ column: 3, row: 0 }, 'horizontal'],
  [{ column: 0, row: 1 }, VERTICAL_TURNOUT],
  [{ column: 1, row: 1 }, 'blankGray']
]
const DESK = PLACED.reduce(
  (layout, [cell, preset]) => placeTile(layout, cell, preset),
  createDesk(5, 3)
)

function file(...routes: DeskRoutesFile['routes'][number][]): DeskRoutesFile {
  return { version: 1, routes }
}

function errorsOf(input: DeskRoutesFile): string[] {
  const result = parseDeskRoutes(input, DESK)
  if (result.ok) {
    throw new Error('expected errors')
  }
  return result.errors
}

const TRAIN: DeskRoutesFile['routes'][number] = {
  name: 'A - Tm1',
  kind: 'train',
  tiles: [
    {
      column: 0,
      row: 0,
      signal: { layer: 'signalMain', aspect: 'green' }
    },
    { column: 2, row: 0, points: 'diagonal' },
    { column: 3, row: 0 }
  ]
}

describe('isValidRouteName', () => {
  it.each(['A', 'A - Tm1', 'x'.repeat(MAX_ROUTE_NAME_LENGTH)])(
    'accepts %j',
    name => {
      expect(isValidRouteName(name)).toBe(true)
    }
  )

  it.each([
    '',
    '   ',
    'x'.repeat(MAX_ROUTE_NAME_LENGTH + 1),
    'a\nb',
    'a\u0000',
    3,
    null,
    undefined
  ])('rejects %j', name => {
    expect(isValidRouteName(name)).toBe(false)
  })
})

describe('parseDeskRoutes', () => {
  it('accepts an empty list', () => {
    expect(parseDeskRoutes(file(), DESK)).toEqual({
      ok: true,
      routes: emptyRoutes()
    })
  })

  it('accepts a train route with a signal and turnout points', () => {
    expect(parseDeskRoutes(file(TRAIN), DESK)).toEqual({
      ok: true,
      routes: { version: 1, routes: [TRAIN] }
    })
  })

  it('accepts a shunting route with white main and shunting signals', () => {
    const shunting = {
      name: 'M1',
      kind: 'shunting',
      tiles: [
        { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'white' } },
        {
          column: 1,
          row: 0,
          signal: { layer: 'signalShunting', aspect: 'white' }
        }
      ]
    }
    expect(parseDeskRoutes(file(shunting), DESK)).toMatchObject({ ok: true })
  })

  it.each([
    ['horizontal', { column: 2, row: 0 }],
    ['diagonal', { column: 2, row: 0 }],
    ['vertical', { column: 0, row: 1 }],
    ['diagonal', { column: 0, row: 1 }]
  ])('accepts points %s on the turnout at %j', (points, cell) => {
    const route = { name: 'R', kind: 'train', tiles: [{ ...cell, points }] }
    expect(parseDeskRoutes(file(route), DESK)).toMatchObject({ ok: true })
  })

  it('drops unknown fields', () => {
    const route = {
      name: 'R',
      kind: 'train',
      extra: 1,
      tiles: [
        {
          column: 0,
          row: 0,
          extra: 2,
          signal: { layer: 'signalMain', aspect: 'green', extra: 3 }
        }
      ]
    }
    const input = { version: 1, extra: 4, routes: [route] }
    expect(parseDeskRoutes(input as DeskRoutesFile, DESK)).toEqual({
      ok: true,
      routes: {
        version: 1,
        routes: [
          {
            name: 'R',
            kind: 'train',
            tiles: [
              {
                column: 0,
                row: 0,
                signal: { layer: 'signalMain', aspect: 'green' }
              }
            ]
          }
        ]
      }
    })
  })

  it('rejects a wrong version', () => {
    expect(errorsOf({ version: 2, routes: [] })).toEqual([
      'version: expected 1, got 2'
    ])
  })

  it.each(['', '  ', 'x'.repeat(MAX_ROUTE_NAME_LENGTH + 1), 'a\tb'])(
    'rejects the name %j',
    name => {
      expect(errorsOf(file({ ...TRAIN, name }))).toEqual([
        'routes[0]: name must be 1 to 40 characters, not blank'
      ])
    }
  )

  it('rejects a name used twice, ignoring case', () => {
    expect(errorsOf(file(TRAIN, { ...TRAIN, name: 'a - tm1' }))).toEqual([
      'routes[1]: the name "a - tm1" is already used'
    ])
  })

  it('rejects an unknown kind', () => {
    expect(errorsOf(file({ ...TRAIN, kind: 'express' }))).toEqual([
      'routes[0]: unknown kind "express"'
    ])
  })

  it('rejects a tile that is not on the desk', () => {
    const route = { ...TRAIN, tiles: [{ column: 4, row: 2 }] }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: no tile at (4, 2)'
    ])
  })

  it('rejects a tile without a route', () => {
    const route = { ...TRAIN, tiles: [{ column: 1, row: 1 }] }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: the tile at (1, 1) has no route'
    ])
  })

  it('rejects a tile twice in a route', () => {
    const route = {
      ...TRAIN,
      tiles: [
        { column: 3, row: 0 },
        { column: 3, row: 0 }
      ]
    }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[1]: (3, 0) is already in the route'
    ])
  })

  it('rejects points on a tile that is not a turnout', () => {
    const route = {
      ...TRAIN,
      tiles: [{ column: 3, row: 0, points: 'horizontal' }]
    }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: points: the tile at (3, 0) is not a turnout'
    ])
  })

  it.each([
    ['vertical', { column: 2, row: 0 }],
    ['horizontal', { column: 0, row: 1 }],
    ['sideways', { column: 2, row: 0 }]
  ])('rejects points %s on the turnout at %j', (points, cell) => {
    const route = { ...TRAIN, tiles: [{ ...cell, points }] }
    expect(errorsOf(file(route))).toEqual([
      `routes[0].tiles[0]: points: "${points}" does not match the turnout at (${cell.column}, ${cell.row})`
    ])
  })

  it('rejects a signal on a tile without that layer', () => {
    const route = {
      ...TRAIN,
      tiles: [
        { column: 3, row: 0, signal: { layer: 'signalMain', aspect: 'green' } }
      ]
    }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: signal: the tile has no signalMain layer'
    ])
  })

  it.each([
    ['train', 'signalMain', 'white'],
    ['train', 'signalMain', 'red'],
    ['train', 'signalMain', 'white-red'],
    ['shunting', 'signalMain', 'green'],
    ['shunting', 'signalShunting', 'blue']
  ])('rejects %s route with %s showing %s', (kind, layer, aspect) => {
    const column = layer === 'signalMain' ? 0 : 1
    const route = {
      name: 'R',
      kind,
      tiles: [{ column, row: 0, signal: { layer, aspect } }]
    }
    expect(errorsOf(file(route))).toEqual([
      expect.stringContaining('is not allowed on')
    ])
  })

  it('rejects a shunting signal in a train route', () => {
    const route = {
      ...TRAIN,
      tiles: [
        {
          column: 1,
          row: 0,
          signal: { layer: 'signalShunting', aspect: 'white' }
        }
      ]
    }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: signal: layer "signalShunting" is not allowed in a train route'
    ])
  })

  it('rejects an unknown signal layer, including inherited names', () => {
    const route = {
      ...TRAIN,
      tiles: [
        { column: 0, row: 0, signal: { layer: 'toString', aspect: 'green' } }
      ]
    }
    expect(errorsOf(file(route))).toEqual([
      'routes[0].tiles[0]: signal: layer "toString" is not allowed in a train route'
    ])
  })

  it('collects the errors of every route', () => {
    const bad = { name: '', kind: 'x', tiles: [{ column: 9, row: 9 }] }
    expect(errorsOf(file(bad, bad))).toHaveLength(6)
  })
})

describe('list operations', () => {
  const ROUTE: DeskRoute = { name: 'One', kind: 'train', tiles: [] }
  const OTHER: DeskRoute = { name: 'Two', kind: 'shunting', tiles: [] }
  const ROUTES: DeskRoutes = { version: 1, routes: [ROUTE, OTHER] }

  it('addRoute appends without mutating', () => {
    const before: DeskRoutes = { version: 1, routes: [ROUTE] }
    const result = addRoute(before, OTHER)
    expect(result.routes).toEqual([ROUTE, OTHER])
    expect(before.routes).toEqual([ROUTE])
  })

  it('addRoute rejects a taken or invalid name', () => {
    expect(() => addRoute(ROUTES, { ...ROUTE, name: 'TWO' })).toThrow(
      RangeError
    )
    expect(() => addRoute(ROUTES, { ...ROUTE, name: ' ' })).toThrow(RangeError)
  })

  it('renameRoute renames only that route without mutating', () => {
    const result = renameRoute(ROUTES, 'One', 'Uno')
    expect(result.routes.map(route => route.name)).toEqual(['Uno', 'Two'])
    expect(ROUTES.routes[0]?.name).toBe('One')
  })

  it('renameRoute allows a change of case and the same name', () => {
    expect(renameRoute(ROUTES, 'One', 'ONE').routes[0]?.name).toBe('ONE')
    expect(renameRoute(ROUTES, 'One', 'One')).toBe(ROUTES)
  })

  it('renameRoute rejects a taken or invalid name and an unknown route', () => {
    expect(() => renameRoute(ROUTES, 'One', 'two')).toThrow(RangeError)
    expect(() => renameRoute(ROUTES, 'One', '')).toThrow(RangeError)
    expect(() => renameRoute(ROUTES, 'Nope', 'Uno')).toThrow(RangeError)
  })

  it('removeRoute drops the route without mutating', () => {
    expect(removeRoute(ROUTES, 'One').routes).toEqual([OTHER])
    expect(ROUTES.routes).toHaveLength(2)
  })

  it('removeRoute of an unknown route changes nothing', () => {
    expect(removeRoute(ROUTES, 'Nope')).toBe(ROUTES)
  })

  it('isRouteNameTaken ignores case and the route being renamed', () => {
    expect(isRouteNameTaken(ROUTES, 'one')).toBe(true)
    expect(isRouteNameTaken(ROUTES, 'one', 'One')).toBe(false)
    expect(isRouteNameTaken(ROUTES, 'Three')).toBe(false)
  })
})
