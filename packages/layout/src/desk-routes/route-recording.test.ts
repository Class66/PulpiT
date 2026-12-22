import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile,
  tileLayers
} from '../desk-layout/desk-layout.ts'
import { resourceTileFiles } from '../tile/resource-tile-files.ts'
import type { TileLayers } from '../tile/layers.ts'
import type { TilePresetName } from '../tile-presets/tile-presets.ts'
import type { RouteKind, RouteTile } from './desk-routes.ts'
import {
  canStartRoute,
  facesDirection,
  isNeighbour,
  routeSignals,
  routeTileInfo,
  routeTileStates,
  tileDirections,
  toggleRouteTile,
  withRouteSignals,
  type RouteDirection
} from './route-recording.ts'

const HORIZONTAL_TURNOUT =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'
const VERTICAL_TURNOUT =
  'verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft'

function layersOf(preset: TilePresetName): TileLayers {
  return tileLayers({ preset })
}

// One row of presets per entry, from the top left corner.
function deskOf(...rows: TilePresetName[][]) {
  const columns = Math.max(...rows.map(row => row.length))
  let desk = createDesk(columns, rows.length)
  for (const [row, presets] of rows.entries()) {
    for (const [column, preset] of presets.entries()) {
      desk = placeTile(desk, { column, row }, preset)
    }
  }
  return desk
}

const DIRECTIONS: RouteDirection[] = [
  'leftToRight',
  'rightToLeft',
  'topToBottom',
  'bottomToTop'
]

// The directions a signal faces.
function facing(layers: TileLayers, layer: 'signalMain' | 'signalShunting') {
  return DIRECTIONS.filter(direction =>
    facesDirection(direction, layers, layer)
  )
}

const cells = (...pairs: [number, number][]) =>
  pairs.map(([column, row]) => ({ column, row }))

describe('routeTileInfo', () => {
  it('describes a horizontal turnout', () => {
    expect(routeTileInfo(layersOf(HORIZONTAL_TURNOUT))).toEqual({
      isRecordable: true,
      isTurnout: true,
      axis: 'horizontal',
      signals: []
    })
  })

  it('describes a vertical turnout', () => {
    expect(routeTileInfo(layersOf(VERTICAL_TURNOUT))).toMatchObject({
      isTurnout: true,
      axis: 'vertical'
    })
  })

  it('lists the signal layers', () => {
    expect(
      routeTileInfo(layersOf('horizontalSignalMainBottomLeft')).signals
    ).toEqual(['signalMain'])
    expect(
      routeTileInfo(layersOf('horizontalSignalShuntingBottomLeft')).signals
    ).toEqual(['signalShunting'])
  })

  it('records a route without states; a repeater signal is not listed', () => {
    expect(routeTileInfo(layersOf('horizontal'))).toEqual({
      isRecordable: true,
      isTurnout: false,
      axis: 'horizontal',
      signals: []
    })
    expect(
      routeTileInfo(layersOf('horizontalSignalRepeaterBottomLeft')).signals
    ).toEqual([])
  })

  it('has no axis on a diagonal route and records it', () => {
    expect(routeTileInfo(layersOf('diagonalTopLeftOff'))).toEqual({
      isRecordable: true,
      isTurnout: false,
      axis: undefined,
      signals: []
    })
  })

  it('does not record a tile without a route', () => {
    expect(routeTileInfo(layersOf('blankGray')).isRecordable).toBe(false)
  })
})

describe('canStartRoute', () => {
  it.each<[RouteKind, TilePresetName, boolean]>([
    ['train', 'horizontalSignalMainBottomLeft', true],
    ['train', 'horizontalOffSignalMainTopRight', true],
    ['train', 'horizontalSignalShuntingBottomLeft', false],
    ['train', 'diagonalTopLeftSignalShuntingBottomLeft', false],
    ['train', 'horizontalSignalRepeaterBottomLeft', false],
    ['train', 'horizontalOff', false],
    ['train', 'blankGray', false],
    ['shunting', 'horizontalSignalMainBottomLeft', true],
    ['shunting', 'horizontalSignalShuntingBottomLeft', true],
    ['shunting', 'diagonalTopLeftSignalShuntingBottomLeft', true],
    ['shunting', 'horizontalSignalRepeaterBottomLeft', false],
    ['shunting', 'horizontalOff', false],
    ['shunting', 'blankGray', false]
  ])('%s route from %s: %s', (kind, preset, expected) => {
    expect(canStartRoute(kind, layersOf(preset))).toBe(expected)
  })
})

describe('isNeighbour', () => {
  const centre = { column: 3, row: 3 }

  it.each([
    [2, 3],
    [4, 3],
    [3, 2],
    [3, 4]
  ])('accepts the cell (%i, %i) beside (3, 3)', (column, row) => {
    expect(isNeighbour(centre, { column, row })).toBe(true)
  })

  it.each([
    [2, 2],
    [4, 4],
    [2, 4],
    [4, 2],
    [3, 3],
    [5, 3],
    [3, 1]
  ])('rejects the cell (%i, %i)', (column, row) => {
    expect(isNeighbour(centre, { column, row })).toBe(false)
  })
})

describe('toggleRouteTile', () => {
  const start: RouteTile[] = [{ column: 3, row: 3 }]

  it('starts a route with any tile', () => {
    expect(toggleRouteTile([], { column: 7, row: 2 })).toEqual([
      { column: 7, row: 2 }
    ])
  })

  it.each([
    [2, 3],
    [4, 3],
    [3, 2],
    [3, 4]
  ])('appends the neighbour (%i, %i) of the last tile', (column, row) => {
    expect(toggleRouteTile(start, { column, row })).toEqual([
      { column: 3, row: 3 },
      { column, row }
    ])
  })

  it.each([
    [2, 2],
    [4, 4],
    [2, 4],
    [4, 2]
  ])(
    'leaves the tiles as they were for the diagonal cell (%i, %i)',
    (column, row) => {
      expect(toggleRouteTile(start, { column, row })).toBe(start)
    }
  )

  it('leaves the tiles as they were for a cell that is not a neighbour', () => {
    expect(toggleRouteTile(start, { column: 3, row: 5 })).toBe(start)
  })

  it('only the last tile counts as the one to continue from', () => {
    const tiles = [...start, { column: 4, row: 3 }]
    expect(toggleRouteTile(tiles, { column: 3, row: 2 })).toBe(tiles)
  })

  it('removes the last tile', () => {
    const tiles = [...start, { column: 4, row: 3 }]
    expect(toggleRouteTile(tiles, { column: 4, row: 3 })).toEqual(start)
    expect(toggleRouteTile(start, { column: 3, row: 3 })).toEqual([])
  })

  it('leaves a locked tile that is not the last one, so the route has no gap', () => {
    const tiles = [...start, { column: 4, row: 3 }, { column: 5, row: 3 }]
    expect(toggleRouteTile(tiles, { column: 4, row: 3 })).toBe(tiles)
    expect(toggleRouteTile(tiles, { column: 3, row: 3 })).toBe(tiles)
  })

  it('unlocks tile by tile from the end', () => {
    const tiles = [...start, { column: 4, row: 3 }, { column: 5, row: 3 }]
    const once = toggleRouteTile(tiles, { column: 5, row: 3 })
    expect(toggleRouteTile(once, { column: 4, row: 3 })).toEqual(start)
  })

  it('keeps the points of a turnout and leaves the field out elsewhere', () => {
    const tiles = toggleRouteTile(start, { column: 4, row: 3 }, 'diagonal')
    expect(tiles.at(-1)).toEqual({ column: 4, row: 3, points: 'diagonal' })
    expect(toggleRouteTile(start, { column: 4, row: 3 }).at(-1)).toStrictEqual({
      column: 4,
      row: 3
    })
  })

  it('does not copy other fields of the clicked tile', () => {
    const clicked = { column: 4, row: 3, preset: 'horizontal' }
    expect(toggleRouteTile(start, clicked).at(-1)).toStrictEqual({
      column: 4,
      row: 3
    })
  })

  it('does not mutate the tiles', () => {
    const tiles = Object.freeze([...start])
    expect(() => toggleRouteTile(tiles, { column: 4, row: 3 })).not.toThrow()
    expect(tiles).toEqual(start)
  })
})

describe('tileDirections', () => {
  it.each<[string, [number, number][], (RouteDirection | undefined)[]]>([
    ['nothing', [], []],
    ['one tile (no direction yet)', [[1, 1]], [undefined]],
    [
      'to the right',
      [
        [1, 1],
        [2, 1],
        [3, 1]
      ],
      ['leftToRight', 'leftToRight', 'leftToRight']
    ],
    [
      'to the left',
      [
        [3, 1],
        [2, 1]
      ],
      ['rightToLeft', 'rightToLeft']
    ],
    [
      'down',
      [
        [1, 1],
        [1, 2],
        [1, 3]
      ],
      ['topToBottom', 'topToBottom', 'topToBottom']
    ],
    [
      'up',
      [
        [1, 3],
        [1, 2]
      ],
      ['bottomToTop', 'bottomToTop']
    ],
    [
      'a route that turns: each tile takes the step that entered it',
      [
        [1, 1],
        [2, 1],
        [2, 2],
        [3, 2],
        [3, 1]
      ],
      [
        'leftToRight',
        'leftToRight',
        'topToBottom',
        'leftToRight',
        'bottomToTop'
      ]
    ]
  ])('%s', (_name, pairs, expected) => {
    expect(tileDirections(cells(...pairs))).toEqual(expected)
  })
})

describe('facesDirection', () => {
  describe('straight route', () => {
    it.each<[TilePresetName, RouteDirection[]]>([
      ['horizontalSignalMainBottomLeft', ['leftToRight']],
      ['horizontalSignalMainTopRight', ['rightToLeft']],
      ['horizontalOffSignalMainBottomLeft', ['leftToRight']],
      ['horizontalOffSignalMainTopRight', ['rightToLeft']],
      ['horizontalSignalMainTopLeft', []],
      ['horizontalSignalMainBottomRight', []]
    ])('main signal on %s faces %j', (preset, expected) => {
      expect(facing(layersOf(preset), 'signalMain')).toEqual(expected)
    })

    it.each<[TilePresetName, RouteDirection[]]>([
      ['horizontalSignalShuntingBottomLeft', ['leftToRight']],
      ['horizontalSignalShuntingTopRight', ['rightToLeft']],
      ['horizontalOffSignalShuntingBottomLeft', ['leftToRight']],
      ['horizontalSignalShuntingTopLeft', []],
      ['horizontalSignalShuntingBottomRight', []]
    ])('shunting signal on %s faces %j', (preset, expected) => {
      expect(facing(layersOf(preset), 'signalShunting')).toEqual(expected)
    })

    it('no straight signal graphic matches a vertical direction', () => {
      const files = [
        ...resourceTileFiles['assets/tiles/signal-main'],
        ...resourceTileFiles['assets/tiles/signal-shunting']
      ].filter(file => !file.startsWith('signal-shunting-diagonal'))
      expect(files.length).toBeGreaterThan(0)
      for (const file of files) {
        const layer = file.startsWith('signal-main')
          ? 'signalMain'
          : 'signalShunting'
        const layers = { [layer]: file } as TileLayers
        expect(facesDirection('topToBottom', layers, layer)).toBe(false)
        expect(facesDirection('bottomToTop', layers, layer)).toBe(false)
      }
    })
  })

  describe('shunting signal on a diagonal route', () => {
    it.each<[TilePresetName, RouteDirection]>([
      ['diagonalTopLeftSignalShuntingBottomLeft', 'leftToRight'],
      ['diagonalBottomLeftSignalShuntingTopLeft', 'leftToRight'],
      ['diagonalBottomRightSignalShuntingTopRight', 'rightToLeft'],
      ['diagonalTopRightSignalShuntingBottomRight', 'rightToLeft'],
      ['diagonalTopLeftSignalShuntingTopRight', 'topToBottom'],
      ['diagonalTopRightSignalShuntingTopLeft', 'topToBottom'],
      ['diagonalBottomLeftSignalShuntingBottomRight', 'bottomToTop'],
      ['diagonalBottomRightSignalShuntingBottomLeft', 'bottomToTop'],
      ['diagonalTopLeftOffSignalShuntingBottomLeft', 'leftToRight'],
      ['diagonalBottomLeftOffSignalShuntingTopLeft', 'leftToRight'],
      ['diagonalBottomRightOffSignalShuntingTopRight', 'rightToLeft'],
      ['diagonalTopRightOffSignalShuntingBottomRight', 'rightToLeft'],
      ['diagonalTopLeftOffSignalShuntingTopRight', 'topToBottom'],
      ['diagonalTopRightOffSignalShuntingTopLeft', 'topToBottom'],
      ['diagonalBottomLeftOffSignalShuntingBottomRight', 'bottomToTop'],
      ['diagonalBottomRightOffSignalShuntingBottomLeft', 'bottomToTop']
    ])('%s faces only %s', (preset, expected) => {
      expect(facing(layersOf(preset), 'signalShunting')).toEqual([expected])
    })

    it('does not face anything without a diagonal route', () => {
      const layers: TileLayers = {
        signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
      }
      expect(facing(layers, 'signalShunting')).toEqual([])
    })
  })

  it('never faces a direction without a signal of that layer', () => {
    expect(facing(layersOf('horizontalOff'), 'signalMain')).toEqual([])
    expect(
      facing(layersOf('horizontalSignalMainBottomLeft'), 'signalShunting')
    ).toEqual([])
  })
})

describe('routeSignals', () => {
  // Row 0: main BL, track, main TR, track, shunting BL, main BL.
  const desk = deskOf([
    'horizontalSignalMainBottomLeft',
    'horizontalOff',
    'horizontalSignalMainTopRight',
    'horizontal',
    'horizontalSignalShuntingBottomLeft',
    'horizontalSignalMainBottomLeft'
  ])
  const row0 = (...columns: number[]) =>
    columns.map(column => ({ column, row: 0 }))

  it('train: the start signal and the main signals facing the direction turn green', () => {
    expect(routeSignals(desk, row0(0, 1, 2, 3, 4, 5), 'train')).toEqual([
      { layer: 'signalMain', aspect: 'green' },
      undefined,
      undefined,
      undefined,
      undefined,
      { layer: 'signalMain', aspect: 'green' }
    ])
  })

  it('train: the start signal turns green even when it faces the other way', () => {
    expect(routeSignals(desk, row0(2, 3), 'train')[0]).toEqual({
      layer: 'signalMain',
      aspect: 'green'
    })
  })

  it('train: a main signal facing away from the direction stays', () => {
    // Tile 2 is a top-right signal: it faces right to left, the route goes left to right.
    expect(routeSignals(desk, row0(1, 2, 3), 'train')).toEqual([
      undefined,
      undefined,
      undefined
    ])
    expect(routeSignals(desk, row0(3, 2, 1), 'train')[1]).toEqual({
      layer: 'signalMain',
      aspect: 'green'
    })
  })

  it('train: shunting signals do not change', () => {
    expect(routeSignals(desk, row0(3, 4, 5), 'train')).toEqual([
      undefined,
      undefined,
      { layer: 'signalMain', aspect: 'green' }
    ])
  })

  it('shunting: a main signal turns steady white, a shunting signal white', () => {
    expect(routeSignals(desk, row0(0, 1, 4), 'shunting')).toEqual([
      { layer: 'signalMain', aspect: 'white' },
      undefined,
      { layer: 'signalShunting', aspect: 'white' }
    ])
    expect(routeSignals(desk, row0(4, 5), 'shunting')).toEqual([
      { layer: 'signalShunting', aspect: 'white' },
      { layer: 'signalMain', aspect: 'white' }
    ])
  })

  it('shunting: the start signal changes whichever way it faces', () => {
    expect(routeSignals(desk, row0(4, 3), 'shunting')[0]).toEqual({
      layer: 'signalShunting',
      aspect: 'white'
    })
  })

  it('a route that does not start at a signal has no start signal', () => {
    expect(routeSignals(desk, row0(1, 2), 'train')[0]).toBeUndefined()
    expect(routeSignals(desk, row0(3, 4), 'train')[0]).toBeUndefined()
    expect(routeSignals(desk, row0(1, 2), 'shunting')[0]).toBeUndefined()
  })

  it('a one-tile route changes only its start signal', () => {
    expect(routeSignals(desk, row0(0), 'train')).toEqual([
      { layer: 'signalMain', aspect: 'green' }
    ])
  })

  it('recomputes after a tile is unlocked', () => {
    // Left to right: the shunting signal starts, the main signal beside it faces the direction.
    const locked = toggleRouteTile([{ column: 4, row: 0 }], {
      column: 5,
      row: 0
    })
    expect(routeSignals(desk, locked, 'shunting')).toEqual([
      { layer: 'signalShunting', aspect: 'white' },
      { layer: 'signalMain', aspect: 'white' }
    ])
    // Unlocking the last tile leaves a route of one tile: only its start signal.
    const unlocked = toggleRouteTile(locked, { column: 5, row: 0 })
    expect(routeSignals(desk, unlocked, 'shunting')).toEqual([
      { layer: 'signalShunting', aspect: 'white' }
    ])
  })

  it('skips a tile that is not on the desk', () => {
    expect(routeSignals(desk, [{ column: 9, row: 9 }], 'train')).toEqual([
      undefined
    ])
  })

  it('a route that turns takes the direction per tile', () => {
    const turning = deskOf(
      ['diagonalTopLeftSignalShuntingBottomLeft', 'blankGray'],
      ['horizontalSignalMainBottomLeft', 'horizontalSignalMainBottomLeft']
    )
    // Down, then right: the first tile starts the route; the main signal below it
    // faces left to right, not top to bottom, so it stays; the last one faces right.
    expect(
      routeSignals(turning, cells([0, 0], [0, 1], [1, 1]), 'shunting')
    ).toEqual([
      { layer: 'signalShunting', aspect: 'white' },
      undefined,
      { layer: 'signalMain', aspect: 'white' }
    ])
  })
})

describe('withRouteSignals', () => {
  const desk = deskOf([
    'horizontalSignalMainBottomLeft',
    HORIZONTAL_TURNOUT,
    'horizontalSignalMainBottomLeft'
  ])

  it('adds the signals and keeps the points', () => {
    const tiles: RouteTile[] = [
      { column: 0, row: 0 },
      { column: 1, row: 0, points: 'diagonal' },
      { column: 2, row: 0 }
    ]
    expect(withRouteSignals(desk, tiles, 'train')).toEqual([
      { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'green' } },
      { column: 1, row: 0, points: 'diagonal' },
      { column: 2, row: 0, signal: { layer: 'signalMain', aspect: 'green' } }
    ])
  })

  it('recomputes a signal that is already there', () => {
    const tiles: RouteTile[] = [
      { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'green' } },
      { column: 1, row: 0 }
    ]
    expect(withRouteSignals(desk, tiles, 'shunting')[0]?.signal).toEqual({
      layer: 'signalMain',
      aspect: 'white'
    })
  })

  it('leaves no undefined fields', () => {
    const [tile] = withRouteSignals(desk, [{ column: 1, row: 0 }], 'train')
    expect(tile).toStrictEqual({ column: 1, row: 0 })
  })
})

describe('routeTileStates', () => {
  const desk = deskOf(
    [
      'horizontalOffSignalMainBottomLeft',
      HORIZONTAL_TURNOUT,
      'horizontal',
      'blankGray'
    ],
    [VERTICAL_TURNOUT, 'diagonalTopLeftOffSignalShuntingBottomLeft']
  )
  const states = (tiles: RouteTile[]) => routeTileStates(desk, { tiles })

  it('locks the route of a tile with states', () => {
    expect(states([{ column: 0, row: 0 }]).get('0,0')).toEqual({
      routeStraightState: 'locked'
    })
    expect(states([{ column: 1, row: 1 }]).get('1,1')).toEqual({
      routeDiagonalState: 'locked'
    })
  })

  it('a horizontal turnout set straight shows the straight route locked', () => {
    expect(
      states([{ column: 1, row: 0, points: 'horizontal' }]).get('1,0')
    ).toEqual({
      routeStraightState: 'locked',
      routeDiagonalState: 'off',
      pressed: false
    })
  })

  it('a horizontal turnout set diagonal shows the diagonal route locked and the button pressed', () => {
    expect(
      states([{ column: 1, row: 0, points: 'diagonal' }]).get('1,0')
    ).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'locked',
      pressed: true
    })
  })

  it('a vertical turnout follows its points too', () => {
    expect(
      states([{ column: 0, row: 1, points: 'vertical' }]).get('0,1')
    ).toMatchObject({ routeStraightState: 'locked', pressed: false })
    expect(
      states([{ column: 0, row: 1, points: 'diagonal' }]).get('0,1')
    ).toMatchObject({ routeDiagonalState: 'locked', pressed: true })
  })

  it('a turnout without points shows the straight route', () => {
    expect(states([{ column: 1, row: 0 }]).get('1,0')).toMatchObject({
      routeStraightState: 'locked',
      pressed: false
    })
  })

  it('a tile without states gets no route state', () => {
    expect(states([{ column: 2, row: 0 }]).get('2,0')).toEqual({})
  })

  it('sets the signal colours', () => {
    const map = states([
      { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'white' } },
      {
        column: 1,
        row: 1,
        signal: { layer: 'signalShunting', aspect: 'white' }
      }
    ])
    expect(map.get('0,0')).toEqual({
      routeStraightState: 'locked',
      signalMainColor: 'white'
    })
    expect(map.get('1,1')).toEqual({
      routeDiagonalState: 'locked',
      signalShuntingColor: 'white'
    })
  })

  it('has an entry for the tiles of the route only, and skips a missing tile', () => {
    const map = states([
      { column: 2, row: 0 },
      { column: 9, row: 9 }
    ])
    expect([...map.keys()]).toEqual(['2,0'])
    expect(states([]).size).toBe(0)
  })
})
