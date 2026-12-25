import { describe, expect, it } from 'vitest'
import { cellLabel } from '@pulpit/layout/desk-layout/column-label.ts'
import {
  createDesk,
  placeTile,
  setSymbol,
  type DeskLayout
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  addRoute,
  emptyRoutes,
  type DeskRoute,
  type DeskRoutes,
  type RouteSignal
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'
import {
  buildSrkTopology,
  type SrkButton,
  type SrkRoute,
  type SrkTopology
} from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

type Entry = [
  column: number,
  row: number,
  preset: TilePresetName,
  symbol?: string
]

function desk(entries: Entry[]): DeskLayout {
  let layout = createDesk(8, 5)
  for (const [column, row, preset, symbol] of entries) {
    layout = placeTile(layout, { column, row }, preset)
    if (symbol !== undefined) {
      layout = setSymbol(layout, { column, row }, symbol)
    }
  }
  return layout
}

function routesOf(...routes: DeskRoute[]): DeskRoutes {
  return routes.reduce(addRoute, emptyRoutes())
}

// B4 for the cell key 1,3.
function labelOf(key: string): string {
  const [column, row] = key.split(',').map(Number)
  return cellLabel({ column, row })
}

function byCell<V>(
  map: ReadonlyMap<string, V>,
  show: (value: V) => string = String
): Record<string, string> {
  return Object.fromEntries(
    [...map].map(([key, value]) => [labelOf(key), show(value)])
  )
}

function describeButton(button: SrkButton): string {
  return button.action === 'turnout'
    ? 'turnout'
    : `${button.action} ${button.signal}`
}

function shownRoute({ name, start, signals, turnouts, keys }: SrkRoute) {
  return {
    name,
    start,
    signals: signals.map(({ signal, command }) => `${command} ${signal}`),
    turnouts: turnouts.map(
      ({ key, isDiverging }) =>
        `${labelOf(key)} ${isDiverging ? 'diverging' : 'straight'}`
    ),
    tiles: keys.map(labelOf).join(' ')
  }
}

function routeNamed(topology: SrkTopology, name: string): SrkRoute {
  const route = topology.routes.find(other => other.name === name)
  if (!route) {
    throw new Error(`No route named ${name}`)
  }
  return route
}

const GREEN: TilePresetName = 'horizontalButtonGreenBottomRight'
const WHITE: TilePresetName = 'horizontalButtonWhiteBottomRight'
const SIGNAL: TilePresetName = 'horizontalOffSignalMainBottomLeft'
const SHUNTING: TilePresetName = 'horizontalOffSignalShuntingTopRight'
const REPEATER: TilePresetName = 'horizontalSignalRepeaterTopRight'
const TRACK: TilePresetName = 'horizontalOff'
const TURNOUT: TilePresetName =
  'horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusHorizontalTopRight'
const PROCEED: RouteSignal = { layer: 'signalMain', aspect: 'green' }
const SHUNT: RouteSignal = { layer: 'signalMain', aspect: 'white' }

describe('buildSrkTopology', () => {
  describe('on the server desk', () => {
    const { layout, routes } = serverDesk()
    const topology = buildSrkTopology(layout, routes)

    it('can operate everything', () => {
      expect(topology.problems).toEqual([])
    })

    it('names main signals after their green buttons and shunting signals after themselves', () => {
      const signals = new Map(
        [...topology.signals.values()].map(({ key, kind, name }) => [
          key,
          `${kind} ${name}`
        ])
      )
      expect(byCell(signals)).toEqual({
        C4: 'main A',
        F4: 'main B',
        F5: 'main C',
        N4: 'main D',
        M5: 'main E',
        Q4: 'main F',
        M7: 'shunting Tm1',
        O6: 'shunting Tm2',
        P5: 'shunting Tm3'
      })
    })

    it('knows what every button does', () => {
      expect(byCell(topology.buttons, describeButton)).toEqual({
        B2: 'release A',
        C2: 'release B',
        D2: 'release C',
        P2: 'release D',
        Q2: 'release E',
        R2: 'release F',
        P8: 'release Tm1',
        Q8: 'release Tm2',
        R8: 'release Tm3',
        F2: 'substitute A',
        G2: 'substitute B',
        H2: 'substitute C',
        L2: 'substitute D',
        M2: 'substitute E',
        N2: 'substitute F',
        B4: 'proceed A',
        G4: 'proceed B',
        G5: 'proceed C',
        M4: 'proceed D',
        L5: 'proceed E',
        R4: 'proceed F',
        A4: 'shunting A',
        H4: 'shunting B',
        H5: 'shunting C',
        L4: 'shunting D',
        K5: 'shunting E',
        S4: 'shunting F',
        M7: 'shunting Tm1',
        O6: 'shunting Tm2',
        P5: 'shunting Tm3',
        E4: 'turnout',
        O4: 'turnout',
        N5: 'turnout',
        O5: 'turnout',
        N6: 'turnout'
      })
    })

    it('finds the repeater signal and the turnouts with their numbers', () => {
      expect(byCell(topology.repeaters)).toEqual({ T4: 'F' })
      expect(byCell(topology.turnouts)).toEqual({
        E4: '1',
        O4: '2',
        N5: '3',
        O5: '4',
        N6: '5'
      })
    })

    it('keeps every route', () => {
      expect(topology.routes.map(route => route.name)).toEqual(
        routes.routes.map(route => route.name)
      )
    })

    it('reads a train route with two signals', () => {
      expect(shownRoute(routeNamed(topology, '<A -> B -> D -> F>'))).toEqual({
        name: '<A -> B -> D -> F>',
        start: 'A',
        signals: ['proceed A', 'proceed D'],
        turnouts: ['E4 straight', 'O4 straight'],
        tiles: 'C4 D4 E4 F4 G4 H4 I4 J4 K4 L4 M4 N4 O4 P4 Q4'
      })
    })

    it('reads shunting routes from a main signal and from a shunting signal', () => {
      expect(shownRoute(routeNamed(topology, '<B -> A> shunting'))).toEqual({
        name: '<B -> A> shunting',
        start: 'B',
        signals: ['shunting B'],
        turnouts: ['E4 straight'],
        tiles: 'F4 E4 D4 C4'
      })
      expect(shownRoute(routeNamed(topology, '<Tm1 -> F> shunting'))).toEqual({
        name: '<Tm1 -> F> shunting',
        start: 'Tm1',
        signals: ['shunting Tm1'],
        turnouts: [
          'N6 diverging',
          'N5 diverging',
          'O5 diverging',
          'O4 diverging'
        ],
        tiles: 'M7 M6 N6 N5 O5 O4 P4 Q4'
      })
    })
  })

  describe('signals', () => {
    it('reports green buttons that name no main signal', () => {
      const { problems, signals, buttons } = buildSrkTopology(
        desk([
          [0, 1, GREEN],
          [1, 1, SIGNAL],
          [0, 3, GREEN, 'B'],
          [3, 3, SIGNAL],
          [4, 3, GREEN, 'C'],
          [5, 3, SIGNAL]
        ]),
        emptyRoutes()
      )
      expect(problems).toEqual([
        'A2: the green button has no symbol to name its signal',
        'A4: the green button B has no main signal beside it on its route',
        'E4: the green button C has a main signal on both sides'
      ])
      expect(signals.size).toBe(0)
      expect(buttons.size).toBe(0)
    })

    it('reports a main signal with no green button beside it', () => {
      const { problems, signals } = buildSrkTopology(
        desk([[1, 1, SIGNAL]]),
        emptyRoutes()
      )
      expect(problems).toEqual([
        'B2: the main signal has no green button beside it on its route'
      ])
      expect(signals.size).toBe(0)
    })

    it('names no signal with a symbol that names more than one', () => {
      const { problems, signals, buttons } = buildSrkTopology(
        desk([
          [0, 1, GREEN, 'A'],
          [1, 1, SIGNAL],
          [0, 3, GREEN, 'A'],
          [1, 3, SIGNAL],
          [4, 3, SHUNTING, 'A']
        ]),
        emptyRoutes()
      )
      expect(problems).toEqual([
        'A2, A4, E4: the symbol A names more than one signal'
      ])
      expect(signals.size).toBe(0)
      expect(buttons.size).toBe(0)
    })

    it('names no main signal that two green buttons name', () => {
      const { problems, signals } = buildSrkTopology(
        desk([
          [0, 1, GREEN, 'A'],
          [1, 1, SIGNAL],
          [2, 1, GREEN, 'B']
        ]),
        emptyRoutes()
      )
      expect(problems).toEqual([
        'B2: the main signal is named by more than one green button (A, B)'
      ])
      expect(signals.size).toBe(0)
    })

    it('reports a shunting signal without a symbol', () => {
      const { problems, signals } = buildSrkTopology(
        desk([[1, 1, SHUNTING]]),
        emptyRoutes()
      )
      expect(problems).toEqual(['B2: the shunting signal has no symbol'])
      expect(signals.size).toBe(0)
    })
  })

  describe('buttons and repeater signals', () => {
    it('reports those whose symbol names no signal of theirs', () => {
      const { problems, buttons, repeaters } = buildSrkTopology(
        desk([
          [0, 0, WHITE, 'Bm'],
          [1, 0, WHITE],
          [2, 0, WHITE, 'Tm1m'],
          [3, 0, 'buttonSignalSubstitute', 'SzB'],
          [4, 0, 'buttonSignalSubstitute', 'A'],
          [5, 0, REPEATER, 'SpTm1'],
          [6, 0, 'buttonRelease', 'Zb'],
          [7, 0, 'buttonRelease', 'A'],
          [0, 1, GREEN, 'A'],
          [1, 1, SIGNAL],
          [3, 1, SHUNTING, 'Tm1']
        ]),
        emptyRoutes()
      )
      expect(problems).toEqual([
        'A1: the white button Bm names no main signal',
        'B1: the white button names no main signal',
        'C1: the white button Tm1m names no main signal',
        'D1: the substitute signal button SzB names no main signal',
        'E1: the substitute signal button A names no main signal',
        'F1: the repeater signal SpTm1 names no main signal',
        'G1: the release button Zb names no signal',
        'H1: the release button A names no signal'
      ])
      expect(byCell(buttons, describeButton)).toEqual({
        A2: 'proceed A',
        D2: 'shunting Tm1'
      })
      expect(repeaters.size).toBe(0)
    })
  })

  describe('routes', () => {
    // Signal A at B2 with its release button, turnout 1 at D2; signal B at B4 has no release
    // button, and nobody names the main signal at F4.
    const layout = desk([
      [0, 0, 'buttonRelease', 'Za'],
      [0, 1, GREEN, 'A'],
      [1, 1, SIGNAL],
      [2, 1, TRACK],
      [3, 1, TURNOUT, '1'],
      [4, 1, TRACK],
      [0, 3, GREEN, 'B'],
      [1, 3, SIGNAL],
      [5, 3, SIGNAL]
    ])

    it('reads the start signal, the commands, the turnouts and the tiles', () => {
      const topology = buildSrkTopology(
        layout,
        routesOf(
          {
            name: 'A out',
            kind: 'train',
            tiles: [
              { column: 1, row: 1, signal: PROCEED },
              { column: 2, row: 1 },
              { column: 3, row: 1, points: 'diagonal' }
            ]
          },
          {
            name: 'A shunting',
            kind: 'shunting',
            tiles: [
              { column: 1, row: 1, signal: SHUNT },
              { column: 2, row: 1 },
              { column: 3, row: 1 },
              { column: 4, row: 1 }
            ]
          }
        )
      )
      expect(topology.routes.map(shownRoute)).toEqual([
        {
          name: 'A out',
          start: 'A',
          signals: ['proceed A'],
          turnouts: ['D2 diverging'],
          tiles: 'B2 C2 D2'
        },
        {
          name: 'A shunting',
          start: 'A',
          signals: ['shunting A'],
          turnouts: ['D2 straight'],
          tiles: 'B2 C2 D2 E2'
        }
      ])
    })

    it('leaves out the routes that cannot be operated', () => {
      const topology = buildSrkTopology(
        layout,
        routesOf(
          {
            name: 'No signal first',
            kind: 'train',
            tiles: [
              { column: 2, row: 1 },
              { column: 1, row: 1, signal: PROCEED }
            ]
          },
          {
            name: 'Unnamed signal',
            kind: 'train',
            tiles: [{ column: 5, row: 3, signal: PROCEED }]
          },
          {
            name: 'No release',
            kind: 'train',
            tiles: [{ column: 1, row: 3, signal: PROCEED }]
          },
          { name: 'Empty', kind: 'train', tiles: [] }
        )
      )
      expect(topology.routes).toEqual([])
      expect(
        topology.problems.filter(problem => problem.startsWith('Route'))
      ).toEqual([
        'Route "No signal first" is never locked: its first tile has no signal',
        'Route "Unnamed signal" is never locked: the signal at F4 cannot be operated',
        'Route "No release" is never locked: its start signal B has no release button',
        'Route "Empty" is never locked: its first tile has no signal'
      ])
    })
  })
})
