import { describe, expect, it } from 'vitest'
import { tilePresets } from '../tile-presets/tile-presets.ts'
import {
  isLockable,
  isValidRouteName,
  MAX_ROUTE_NAME_LENGTH,
  moveRouteTiles,
  parseRoutes,
  turnoutRoutes,
  type DeskRoute,
  type DeskRouteFile
} from './desk-routes.ts'

// A 4 x 3 grid.
function isInGrid({ column, row }: { column: number; row: number }): boolean {
  return column >= 0 && row >= 0 && column < 4 && row < 3
}

function parse(routes: DeskRouteFile[]) {
  return parseRoutes(routes, isInGrid)
}

describe('isValidRouteName', () => {
  it('accepts 1 to MAX_ROUTE_NAME_LENGTH characters', () => {
    expect(isValidRouteName('A')).toBe(true)
    expect(isValidRouteName('x'.repeat(MAX_ROUTE_NAME_LENGTH))).toBe(true)
    expect(isValidRouteName('x'.repeat(MAX_ROUTE_NAME_LENGTH + 1))).toBe(false)
  })

  it.each(['', '   ', 'A\tB', 'A\nB', 7, undefined])('rejects %j', value => {
    expect(isValidRouteName(value)).toBe(false)
  })
})

describe('isLockable', () => {
  it.each([
    'horizontalOff',
    'verticalOff',
    'diagonalTopLeftOff',
    'horizontalOffSignalMainTopLeft',
    'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'
  ] as const)('%s has a route with states', name => {
    expect(isLockable(tilePresets[name])).toBe(true)
  })

  it.each([
    'horizontal',
    'horizontalSignalMainTopLeft',
    'blankGray',
    'counter',
    'buttonRelease'
  ] as const)('%s has no route with states', name => {
    expect(isLockable(tilePresets[name])).toBe(false)
  })
})

describe('turnoutRoutes', () => {
  it('gives the straight axis and the diagonal of a turnout', () => {
    expect(
      turnoutRoutes(
        tilePresets.horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft
      )
    ).toEqual(['horizontal', 'diagonal'])
    expect(
      turnoutRoutes(
        tilePresets.verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft
      )
    ).toEqual(['vertical', 'diagonal'])
  })

  it('gives nothing for other tiles', () => {
    expect(turnoutRoutes(tilePresets.horizontalOff)).toEqual([])
    expect(turnoutRoutes(tilePresets.diagonalTopLeftOff)).toEqual([])
  })
})

describe('parseRoutes', () => {
  it('keeps the routes and the order of their tiles, trims names and drops unknown fields', () => {
    const file = [
      {
        name: '  A - Tm1 ',
        tiles: [
          { column: 2, row: 1, signal: 'green', extra: 1 },
          { column: 0, row: 0 },
          { column: 1, row: 2, route: 'diagonal' }
        ]
      }
    ]
    expect(parse(file)).toEqual({
      routes: [
        {
          name: 'A - Tm1',
          tiles: [
            { column: 2, row: 1, signal: 'green' },
            { column: 0, row: 0 },
            { column: 1, row: 2, route: 'diagonal' }
          ]
        }
      ],
      errors: []
    })
  })

  it('accepts no routes and a route without tiles', () => {
    expect(parse([])).toEqual({ routes: [], errors: [] })
    expect(parse([{ name: 'A', tiles: [] }]).errors).toEqual([])
  })

  it.each([
    ['', 'routes[0]: name must be 1 to 40 characters, not blank'],
    ['  ', 'routes[0]: name must be 1 to 40 characters, not blank'],
    ['x'.repeat(41), 'routes[0]: name must be 1 to 40 characters, not blank'],
    ['A\u0007', 'routes[0]: name must be 1 to 40 characters, not blank']
  ])('rejects the name %j', (name, error) => {
    expect(parse([{ name, tiles: [] }]).errors).toEqual([error])
  })

  it('rejects a name used twice, compared trimmed', () => {
    expect(
      parse([
        { name: 'A', tiles: [] },
        { name: ' A ', tiles: [] }
      ]).errors
    ).toEqual(['routes[1]: another route is already named "A"'])
  })

  it.each([
    [{ column: 4, row: 0 }, 'routes[0].tiles[0]: (4, 0) is outside the grid'],
    [{ column: 0, row: -1 }, 'routes[0].tiles[0]: (0, -1) is outside the grid'],
    [
      { column: 0, row: 0, route: 'straight' },
      'routes[0].tiles[0]: route must be horizontal, vertical or diagonal'
    ],
    [
      { column: 0, row: 0, signal: 'red' },
      'routes[0].tiles[0]: signal must be green'
    ]
  ])('rejects the tile %j', (tile, error) => {
    expect(parse([{ name: 'A', tiles: [tile] }]).errors).toEqual([error])
  })

  it('rejects a cell twice in one route, but not in two routes', () => {
    const tiles = [{ column: 1, row: 1 }]
    expect(
      parse([{ name: 'A', tiles: [...tiles, { column: 1, row: 1 }] }]).errors
    ).toEqual(['routes[0].tiles[1]: (1, 1) is already in this route'])
    expect(
      parse([
        { name: 'A', tiles },
        { name: 'B', tiles }
      ]).errors
    ).toEqual([])
  })
})

describe('moveRouteTiles', () => {
  it('moves and drops tiles, keeping their order and fields', () => {
    const routes: DeskRoute[] = [
      {
        name: 'A',
        tiles: [
          { column: 3, row: 0, signal: 'green' },
          { column: 1, row: 0 },
          { column: 2, row: 1, route: 'horizontal' }
        ]
      }
    ]
    expect(
      moveRouteTiles(routes, cell =>
        cell.column === 1 ? undefined : { ...cell, column: cell.column - 1 }
      )
    ).toEqual([
      {
        name: 'A',
        tiles: [
          { column: 2, row: 0, signal: 'green' },
          { column: 1, row: 1, route: 'horizontal' }
        ]
      }
    ])
  })
})
