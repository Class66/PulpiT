import { describe, expect, it } from 'vitest'
import {
  addColumn,
  addRow,
  backgroundOf,
  canHaveSymbol,
  removeColumn,
  removeRow,
  tilesInColumn,
  tilesInRow,
  createDesk,
  isValidDeskColumns,
  isValidDeskRows,
  isValidSymbol,
  moveTile,
  parseDeskLayout,
  setBackground,
  setSymbol,
  tileLayers,
  placeTile,
  removeTile,
  tileAt,
  type DeskLayout,
  type DeskLayoutFile
} from './desk-layout.ts'

const VALID: DeskLayoutFile = {
  version: 1,
  columns: 4,
  rows: 3,
  tiles: [
    { column: 2, row: 1, preset: 'horizontalOff' },
    { column: 0, row: 0, preset: 'bumperLeft' }
  ]
}

function errorsOf(file: DeskLayoutFile): string[] {
  const result = parseDeskLayout(file)
  return result.ok ? [] : result.errors
}

describe('parseDeskLayout', () => {
  it('accepts a valid layout and sorts tiles by row, then column', () => {
    expect(parseDeskLayout(VALID)).toEqual({
      ok: true,
      layout: {
        version: 1,
        columns: 4,
        rows: 3,
        tiles: [
          { column: 0, row: 0, preset: 'bumperLeft' },
          { column: 2, row: 1, preset: 'horizontalOff' }
        ]
      }
    })
  })

  it.each([
    [1, 1],
    [75, 25]
  ])('accepts an empty %i x %i desk', (columns, rows) => {
    expect(parseDeskLayout({ version: 1, columns, rows, tiles: [] }).ok).toBe(
      true
    )
  })

  it('accepts a tile in the last cell of the largest desk', () => {
    const tiles = [{ column: 74, row: 24, preset: 'vertical' }]
    expect(
      parseDeskLayout({ version: 1, columns: 75, rows: 25, tiles }).ok
    ).toBe(true)
  })

  it('drops unknown fields', () => {
    const file = JSON.parse(
      '{"version":1,"columns":4,"rows":3,"name":"x","tiles":[{"column":0,"row":0,"preset":"vertical","address":5}]}'
    ) as DeskLayoutFile
    expect(parseDeskLayout(file)).toEqual({
      ok: true,
      layout: {
        version: 1,
        columns: 4,
        rows: 3,
        tiles: [{ column: 0, row: 0, preset: 'vertical' }]
      }
    })
  })

  it('rejects another version', () => {
    expect(errorsOf({ ...VALID, version: 2 })).toEqual([
      'version: expected 1, got 2'
    ])
  })

  it.each([
    [76, 25, 'columns: expected 1 to 75, got 76'],
    [0, 25, 'columns: expected 1 to 75, got 0'],
    [75, 26, 'rows: expected 1 to 25, got 26'],
    [75, 0, 'rows: expected 1 to 25, got 0']
  ])('rejects a %i x %i desk', (columns, rows, error) => {
    expect(errorsOf({ ...VALID, columns, rows, tiles: [] })).toEqual([error])
  })

  it.each([
    [{ column: 4, row: 0 }, 'tiles[0]: (4, 0) is outside the grid'],
    [{ column: 0, row: 3 }, 'tiles[0]: (0, 3) is outside the grid'],
    [{ column: -1, row: 0 }, 'tiles[0]: (-1, 0) is outside the grid']
  ])('rejects a tile at %j', (cell, error) => {
    expect(
      errorsOf({ ...VALID, tiles: [{ ...cell, preset: 'vertical' }] })
    ).toEqual([error])
  })

  it.each(['noSuchPreset', 'toString', '__proto__'])(
    'rejects preset %s',
    preset => {
      expect(
        errorsOf({ ...VALID, tiles: [{ column: 0, row: 0, preset }] })
      ).toEqual([`tiles[0]: unknown preset "${preset}"`])
    }
  )

  it('rejects two tiles in one cell', () => {
    const tiles = [
      { column: 1, row: 1, preset: 'vertical' },
      { column: 1, row: 1, preset: 'horizontal' }
    ]
    expect(errorsOf({ ...VALID, tiles })).toEqual([
      'tiles[1]: another tile is already at (1, 1)'
    ])
  })

  it('reports every error at once', () => {
    const errors = errorsOf({
      version: 2,
      columns: 4,
      rows: 3,
      tiles: [
        { column: 9, row: 0, preset: 'vertical' },
        { column: 0, row: 0, preset: 'nope' }
      ]
    })
    expect(errors).toHaveLength(3)
  })

  it('reads its own output back', () => {
    const result = parseDeskLayout(VALID)
    if (!result.ok) {
      throw new Error('expected a valid layout')
    }
    const roundTrip = parseDeskLayout(
      JSON.parse(JSON.stringify(result.layout)) as DeskLayoutFile
    )
    expect(roundTrip).toEqual(result)
  })
})

describe('isValidDeskColumns', () => {
  it.each([
    [1, true],
    [75, true],
    [0, false],
    [76, false],
    [2.5, false]
  ])('%d is %s', (value, valid) => {
    expect(isValidDeskColumns(value)).toBe(valid)
  })
})

describe('isValidDeskRows', () => {
  it.each([
    [1, true],
    [25, true],
    [0, false],
    [26, false],
    [2.5, false]
  ])('%d is %s', (value, valid) => {
    expect(isValidDeskRows(value)).toBe(valid)
  })
})

describe('createDesk', () => {
  it('creates an empty desk of the given size', () => {
    expect(createDesk(12, 8)).toEqual({
      version: 1,
      columns: 12,
      rows: 8,
      fill: null,
      tiles: []
    })
  })

  it('fills every cell with the given preset, row by row', () => {
    expect(createDesk(2, 2, 'blankGray').tiles).toEqual([
      { column: 0, row: 0, preset: 'blankGray' },
      { column: 1, row: 0, preset: 'blankGray' },
      { column: 0, row: 1, preset: 'blankGray' },
      { column: 1, row: 1, preset: 'blankGray' }
    ])
  })

  it('creates the largest desk, 75 x 25', () => {
    expect(createDesk(75, 25)).toMatchObject({ columns: 75, rows: 25 })
  })

  it.each([
    [0, 5],
    [76, 1],
    [1, 26],
    [1.5, 5]
  ])('rejects %d x %d', (columns, rows) => {
    expect(() => createDesk(columns, rows)).toThrow(RangeError)
  })
})

describe('grid operations', () => {
  const desk: DeskLayout = createDesk(4, 3)

  it('places a tile and finds it', () => {
    const next = placeTile(desk, { column: 1, row: 2 }, 'vertical')
    expect(tileAt(next, { column: 1, row: 2 })).toEqual({
      column: 1,
      row: 2,
      preset: 'vertical'
    })
    expect(tileAt(next, { column: 2, row: 1 })).toBeUndefined()
  })

  it('does not change the original layout', () => {
    placeTile(desk, { column: 0, row: 0 }, 'vertical')
    expect(desk.tiles).toEqual([])
  })

  it('replaces a tile placed in a taken cell', () => {
    const once = placeTile(desk, { column: 0, row: 0 }, 'vertical')
    const twice = placeTile(once, { column: 0, row: 0 }, 'horizontal')
    expect(twice.tiles).toEqual([{ column: 0, row: 0, preset: 'horizontal' }])
  })

  it('changes nothing when placing the same preset in the same cell', () => {
    const once = placeTile(desk, { column: 0, row: 0 }, 'vertical')
    expect(placeTile(once, { column: 0, row: 0 }, 'vertical')).toBe(once)
  })

  it('keeps tiles sorted by row, then column', () => {
    let next = placeTile(desk, { column: 3, row: 2 }, 'vertical')
    next = placeTile(next, { column: 1, row: 0 }, 'horizontal')
    next = placeTile(next, { column: 0, row: 2 }, 'bumperTop')
    expect(next.tiles.map(({ column, row }) => [column, row])).toEqual([
      [1, 0],
      [0, 2],
      [3, 2]
    ])
  })

  it('moves a tile', () => {
    const start = placeTile(desk, { column: 0, row: 0 }, 'vertical')
    const moved = moveTile(start, { column: 0, row: 0 }, { column: 3, row: 2 })
    expect(moved.tiles).toEqual([{ column: 3, row: 2, preset: 'vertical' }])
  })

  it('moves a tile onto another one, replacing it', () => {
    let start = placeTile(desk, { column: 0, row: 0 }, 'vertical')
    start = placeTile(start, { column: 1, row: 0 }, 'horizontal')
    const moved = moveTile(start, { column: 0, row: 0 }, { column: 1, row: 0 })
    expect(moved.tiles).toEqual([{ column: 1, row: 0, preset: 'vertical' }])
  })

  it('changes nothing when moving from an empty cell or onto the same cell', () => {
    const start = placeTile(desk, { column: 0, row: 0 }, 'vertical')
    expect(moveTile(start, { column: 2, row: 2 }, { column: 0, row: 0 })).toBe(
      start
    )
    expect(moveTile(start, { column: 0, row: 0 }, { column: 0, row: 0 })).toBe(
      start
    )
  })

  it('removes a tile', () => {
    const start = placeTile(desk, { column: 2, row: 1 }, 'vertical')
    expect(removeTile(start, { column: 2, row: 1 }).tiles).toEqual([])
    expect(removeTile(start, { column: 0, row: 0 })).toBe(start)
  })

  it.each([
    { column: 4, row: 0 },
    { column: 0, row: 3 },
    { column: -1, row: 0 }
  ])('rejects cell %j outside the grid', cell => {
    expect(() => placeTile(desk, cell, 'vertical')).toThrow(RangeError)
    expect(() => removeTile(desk, cell)).toThrow(RangeError)
    expect(() => moveTile(desk, { column: 0, row: 0 }, cell)).toThrow(
      RangeError
    )
    expect(() => moveTile(desk, cell, { column: 0, row: 0 })).toThrow(
      RangeError
    )
  })
})

describe('setBackground', () => {
  const cell = { column: 0, row: 0 }
  const track = placeTile(createDesk(2, 2), cell, 'horizontal')

  it('changes only the background of a tile with more layers', () => {
    const next = setBackground(track, cell, 'blankGreen')
    expect(next.tiles).toEqual([
      { ...cell, preset: 'horizontal', background: 'blankGreen' }
    ])
    expect(tileLayers(next.tiles[0])).toEqual({
      background: 'tile-green.png',
      routeStraight: 'route-horizontal.png'
    })
  })

  it('drops the field when the own background is chosen again', () => {
    const green = setBackground(track, cell, 'blankGreen')
    expect(setBackground(green, cell, 'blankTealReal')).toEqual(track)
    expect(setBackground(track, cell, 'blankTealReal')).toBe(track)
    expect(setBackground(track, cell, undefined)).toBe(track)
  })

  it('fills, changes and empties a cell without other layers', () => {
    const filled = setBackground(createDesk(2, 2), cell, 'blankGray')
    const changed = setBackground(filled, cell, 'blankGreen')
    expect(changed.tiles).toEqual([{ ...cell, preset: 'blankGreen' }])
    expect(setBackground(changed, cell, undefined).tiles).toEqual([])
  })

  it('moves with the tile and survives a file round trip', () => {
    const green = setBackground(track, cell, 'blankGreen')
    const moved = moveTile(green, cell, { column: 1, row: 1 })
    expect(moved.tiles).toEqual([
      { column: 1, row: 1, preset: 'horizontal', background: 'blankGreen' }
    ])
    expect(parseDeskLayout(moved)).toEqual({ ok: true, layout: moved })
  })

  it('rejects a file with a background that is not one', () => {
    const result = parseDeskLayout({
      version: 1,
      columns: 2,
      rows: 2,
      tiles: [{ ...cell, preset: 'horizontal', background: 'vertical' }]
    })
    expect(result).toEqual({
      ok: false,
      errors: ['tiles[0]: unknown background "vertical"']
    })
  })
})

describe('symbols', () => {
  const cell = { column: 0, row: 0 }
  const track = placeTile(createDesk(2, 2), cell, 'horizontal')

  function fileWith(preset: string, symbol: unknown): DeskLayoutFile {
    // The file is untrusted, so the symbol may be of any type.
    const tile = { ...cell, preset, symbol } as DeskLayoutFile['tiles'][number]
    return { version: 1, columns: 2, rows: 2, tiles: [tile] }
  }

  it('only fits presets with a straight route', () => {
    expect(canHaveSymbol('horizontal')).toBe(true)
    expect(canHaveSymbol('verticalOffButtonGreenTopLeft')).toBe(true)
    expect(canHaveSymbol('diagonalTopLeftOff')).toBe(false)
    expect(canHaveSymbol('diagonalTopLeftSignalShuntingBottomLeft')).toBe(true)
    expect(
      canHaveSymbol('diagonalBottomRightOffSignalShuntingBottomLeft')
    ).toBe(true)
    expect(canHaveSymbol('bumperLeft')).toBe(false)
    expect(canHaveSymbol('counter')).toBe(false)
    expect(canHaveSymbol('buttonRelease')).toBe(true)
    expect(canHaveSymbol('buttonSignalSubstitute')).toBe(true)
    expect(canHaveSymbol('blankTealReal')).toBe(false)
  })

  it.each(['A', 'Zw12', '12345678', 'Tm 1'])('accepts %j', symbol => {
    expect(isValidSymbol(symbol)).toBe(true)
  })

  it.each(['', '   ', '123456789', 'A\nB', 12, null])('rejects %j', symbol => {
    expect(isValidSymbol(symbol)).toBe(false)
  })

  it('adds, changes and removes the symbol of a tile', () => {
    const added = setSymbol(track, cell, 'Zw12')
    expect(added.tiles).toEqual([
      { ...cell, preset: 'horizontal', symbol: 'Zw12' }
    ])
    const changed = setSymbol(added, cell, 'A')
    expect(changed.tiles[0].symbol).toBe('A')
    expect(setSymbol(changed, cell, '  ')).toEqual(track)
    expect(setSymbol(changed, cell, '')).toEqual(track)
  })

  it('changes nothing when the value or the cell does not take it', () => {
    const added = setSymbol(track, cell, 'Zw12')
    expect(setSymbol(added, cell, 'Zw12')).toBe(added)
    expect(setSymbol(track, cell, '')).toBe(track)
    expect(setSymbol(track, { column: 1, row: 1 }, 'A')).toBe(track)
    const bumper = placeTile(createDesk(2, 2), cell, 'bumperLeft')
    expect(setSymbol(bumper, cell, 'A')).toBe(bumper)
    expect(() => setSymbol(track, { column: 2, row: 0 }, 'A')).toThrow(
      RangeError
    )
  })

  it('drops control characters and cuts the value to 8 characters', () => {
    const next = setSymbol(track, cell, 'A\tB\n123456789012')
    expect(next.tiles[0].symbol).toBe('AB123456')
  })

  it('stays when the background changes or the tile moves', () => {
    const added = setSymbol(track, cell, 'Zw12')
    const green = setBackground(added, cell, 'blankGreen')
    expect(green.tiles).toEqual([
      {
        ...cell,
        preset: 'horizontal',
        background: 'blankGreen',
        symbol: 'Zw12'
      }
    ])
    const back = setBackground(green, cell, 'blankTealReal')
    expect(back.tiles).toEqual(added.tiles)
    const moved = moveTile(green, cell, { column: 1, row: 1 })
    expect(moved.tiles[0]).toMatchObject({ column: 1, row: 1, symbol: 'Zw12' })
    expect(parseDeskLayout(moved)).toEqual({ ok: true, layout: moved })
  })

  it('goes away when another preset replaces the tile', () => {
    const added = setSymbol(track, cell, 'Zw12')
    expect(placeTile(added, cell, 'horizontal')).toBe(added)
    expect(placeTile(added, cell, 'vertical').tiles).toEqual([
      { ...cell, preset: 'vertical' }
    ])
  })

  it('reads a symbol from a file', () => {
    expect(parseDeskLayout(fileWith('horizontal', 'Zw12'))).toEqual({
      ok: true,
      layout: {
        version: 1,
        columns: 2,
        rows: 2,
        tiles: [{ ...cell, preset: 'horizontal', symbol: 'Zw12' }]
      }
    })
  })

  it.each(['', ' ', '123456789', 42])(
    'rejects a file with the symbol %j',
    symbol => {
      expect(errorsOf(fileWith('horizontal', symbol))).toEqual([
        'tiles[0]: symbol must be 1 to 8 characters, not blank'
      ])
    }
  )

  it('rejects a file with a symbol on a tile without a place for it', () => {
    expect(errorsOf(fileWith('bumperLeft', 'A'))).toEqual([
      'tiles[0]: preset "bumperLeft" cannot have a symbol'
    ])
  })
})

describe('adding and removing columns and rows', () => {
  // 3 x 3: A1 bumper, B2 horizontal with a symbol and background, C3 horizontal.
  const desk: DeskLayout = {
    version: 1,
    columns: 3,
    rows: 3,
    tiles: [
      { column: 0, row: 0, preset: 'bumperLeft' },
      {
        column: 1,
        row: 1,
        preset: 'horizontal',
        background: 'blankLightTeal',
        symbol: 'Zw1'
      },
      { column: 2, row: 2, preset: 'horizontal' }
    ]
  }

  it('fills an added column and row with the fill of the desk', () => {
    const filled: DeskLayout = { ...desk, fill: 'blankGray' }
    expect(addColumn(filled).columns).toBe(4)
    expect(addColumn(filled).tiles.filter(tile => tile.column === 3)).toEqual(
      [0, 1, 2].map(row => ({ column: 3, row, preset: 'blankGray' }))
    )
    expect(addRow(filled).rows).toBe(4)
    expect(addRow(filled).tiles.filter(tile => tile.row === 3)).toEqual(
      [0, 1, 2].map(column => ({ column, row: 3, preset: 'blankGray' }))
    )
  })

  it('leaves the added cells empty on a desk without tiles', () => {
    expect(addColumn(createDesk(2, 2)).tiles).toEqual([])
    expect(addRow(createDesk(2, 2)).tiles).toEqual([])
  })

  it('copies the neighbouring background on a desk without a fill', () => {
    // Only C3 borders the new cells; B2 and A1 are further in.
    expect(addColumn(desk).tiles.filter(tile => tile.column === 3)).toEqual([
      { column: 3, row: 2, preset: backgroundOf(desk.tiles[2]!) }
    ])
    expect(addRow(desk).tiles.filter(tile => tile.row === 3)).toEqual([
      { column: 2, row: 3, preset: backgroundOf(desk.tiles[2]!) }
    ])
  })

  it('keeps the fill in a file and rejects an unknown one', () => {
    const file = { version: 1, columns: 1, rows: 1, tiles: [] }
    for (const fill of ['blankGray', null]) {
      expect(parseDeskLayout({ ...file, fill })).toEqual({
        ok: true,
        layout: { ...file, fill }
      })
    }
    expect(errorsOf({ ...file, fill: 'horizontal' })).toEqual([
      'fill: unknown background "horizontal"'
    ])
  })

  it('adds up to the size limits', () => {
    expect(addColumn(createDesk(74, 1)).columns).toBe(75)
    expect(() => addColumn(createDesk(75, 1))).toThrow(RangeError)
    expect(addRow(createDesk(1, 24)).rows).toBe(25)
    expect(() => addRow(createDesk(1, 25))).toThrow(RangeError)
  })

  it('counts the tiles in a column and a row', () => {
    expect(tilesInColumn(desk, 1)).toBe(1)
    expect(tilesInRow(desk, 2)).toBe(1)
    expect(tilesInColumn(addColumn(desk), 3)).toBe(1)
  })

  it('removes a column and moves the tiles to its right one column left', () => {
    expect(removeColumn(desk, 1)).toEqual({
      ...desk,
      columns: 2,
      tiles: [
        { column: 0, row: 0, preset: 'bumperLeft' },
        { column: 1, row: 2, preset: 'horizontal' }
      ]
    })
  })

  it('removes a row and moves the tiles below one row up, keeping their fields', () => {
    expect(removeRow(desk, 0)).toEqual({
      ...desk,
      rows: 2,
      tiles: [
        { ...desk.tiles[1], row: 0 },
        { column: 2, row: 1, preset: 'horizontal' }
      ]
    })
  })

  it('keeps the tiles sorted after a removal', () => {
    const layout: DeskLayout = {
      version: 1,
      columns: 3,
      rows: 2,
      tiles: [
        { column: 2, row: 0, preset: 'horizontal' },
        { column: 0, row: 1, preset: 'horizontal' }
      ]
    }
    expect(removeRow(layout, 0).tiles).toEqual([
      { column: 0, row: 0, preset: 'horizontal' }
    ])
    expect(removeColumn(layout, 1).tiles).toEqual([
      { column: 1, row: 0, preset: 'horizontal' },
      { column: 0, row: 1, preset: 'horizontal' }
    ])
  })

  it('refuses to remove the last column or row, or one outside the grid', () => {
    expect(() => removeColumn(createDesk(1, 3), 0)).toThrow(RangeError)
    expect(() => removeRow(createDesk(3, 1), 0)).toThrow(RangeError)
    expect(() => removeColumn(desk, 3)).toThrow(RangeError)
    expect(() => removeRow(desk, -1)).toThrow(RangeError)
  })

  describe('with routes', () => {
    const routed: DeskLayout = {
      ...createDesk(3, 3),
      routes: [
        {
          name: 'A',
          tiles: [
            { column: 2, row: 2, signal: 'green' },
            { column: 1, row: 1 },
            { column: 0, row: 0, route: 'diagonal' }
          ]
        },
        { name: 'B', tiles: [{ column: 1, row: 0 }] }
      ]
    }

    it('drops the route tiles of a removed column and moves the later ones left', () => {
      expect(removeColumn(routed, 1).routes).toEqual([
        {
          name: 'A',
          tiles: [
            { column: 1, row: 2, signal: 'green' },
            { column: 0, row: 0, route: 'diagonal' }
          ]
        },
        // Emptied, not removed: Save desk reports it.
        { name: 'B', tiles: [] }
      ])
    })

    it('drops the route tiles of a removed row and moves the later ones up', () => {
      expect(removeRow(routed, 0).routes).toEqual([
        {
          name: 'A',
          tiles: [
            { column: 2, row: 1, signal: 'green' },
            { column: 1, row: 0 }
          ]
        },
        { name: 'B', tiles: [] }
      ])
    })

    it('leaves a desk without routes without the field', () => {
      expect(removeColumn(desk, 1)).not.toHaveProperty('routes')
      expect(removeRow(desk, 1)).not.toHaveProperty('routes')
    })
  })
})

describe('parseDeskLayout with routes', () => {
  const route = { name: 'A', tiles: [{ column: 2, row: 1 }] }

  it('keeps valid routes', () => {
    const result = parseDeskLayout({ ...VALID, routes: [route] })
    expect(result.ok && result.layout.routes).toEqual([route])
  })

  it('leaves out an empty list, as a file without routes', () => {
    const result = parseDeskLayout({ ...VALID, routes: [] })
    expect(result.ok).toBe(true)
    expect(result.ok && result.layout).not.toHaveProperty('routes')
  })

  it('rejects a desk with a broken route', () => {
    expect(
      errorsOf({
        ...VALID,
        routes: [route, { name: 'A', tiles: [{ column: 4, row: 0 }] }]
      })
    ).toEqual([
      'routes[1]: another route is already named "A"',
      'routes[1].tiles[0]: (4, 0) is outside the grid'
    ])
  })
})
