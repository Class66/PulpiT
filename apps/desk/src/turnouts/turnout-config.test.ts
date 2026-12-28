import { describe, expect, it, vi } from 'vitest'
import { serverDesk } from '../srk/test-fixtures/server-desk.ts'
import { buildSrkTopology } from '../srk/srk-topology.ts'
import {
  fetchTurnoutSetup,
  parseTurnoutDrives,
  parseTurnoutRoutes,
  SERVER_CONFIG_URL,
  TURNOUT_ROUTES_URL,
  TURNOUTS_URL
} from './turnout-config.ts'

const { layout, routes } = serverDesk()
const topology = buildSrkTopology(layout, routes)
const { turnouts } = topology
const ADDRESSES = [1, 2, 3, 4]
const FILE = {
  turnouts: {
    '2': { z21: 4 },
    '3': { z21: 2, throwsOnClick: false },
    '4': { z21: 3, throwsOnClick: false, default: 'diverging' },
    '5': { z21: 1, default: 'straight' }
  }
}

// The cell key of the desk turnout with the symbol.
function keyOf(symbol: string): string {
  const found = [...turnouts].find(([, name]) => name === symbol)
  if (!found) {
    throw new Error(`No turnout ${symbol}`)
  }
  return found[0]
}

function parse(entries: unknown) {
  return parseTurnoutDrives({ turnouts: entries }, turnouts, ADDRESSES)
}

describe('parseTurnoutDrives', () => {
  it('maps the desk turnouts to z21 addresses, straight and thrown by a click if not said otherwise', () => {
    const { drives, problems } = parseTurnoutDrives(FILE, turnouts, ADDRESSES)

    expect(problems).toEqual([])
    expect(drives).toEqual(
      new Map([
        [keyOf('2'), { address: 4, throwsOnClick: true, defaultPosition: 'A' }],
        [
          keyOf('3'),
          { address: 2, throwsOnClick: false, defaultPosition: 'A' }
        ],
        [
          keyOf('4'),
          { address: 3, throwsOnClick: false, defaultPosition: 'B' }
        ],
        [keyOf('5'), { address: 1, throwsOnClick: true, defaultPosition: 'A' }]
      ])
    )
  })

  it.each([[null], [[]], [{}], [{ turnouts: [] }]])(
    'reports a file of the wrong shape: %j',
    file => {
      const { drives, problems } = parseTurnoutDrives(file, turnouts, ADDRESSES)

      expect(drives.size).toBe(0)
      expect(problems).toEqual(['turnout.json: it has no "turnouts" object'])
    }
  )

  it.each([
    [{ '9': { z21: 1 } }, 'there is no turnout 9 on the desk'],
    [
      { '2': { z21: 7 } },
      'turnout 2 has no z21 address known to the server (1, 2, 3, 4)'
    ],
    [
      { '2': { z21: '1' } },
      'turnout 2 has no z21 address known to the server (1, 2, 3, 4)'
    ],
    [
      { '2': null },
      'turnout 2 has no z21 address known to the server (1, 2, 3, 4)'
    ],
    [
      { '2': { z21: 1, throwsOnClick: 'no' } },
      'throwsOnClick of turnout 2 is neither true nor false'
    ],
    [
      { '2': { z21: 1, default: 'left' } },
      'the default of turnout 2 is neither straight nor diverging'
    ]
  ])('leaves out the entry %j', (entries, problem) => {
    const { drives, problems } = parse({ ...entries, '5': { z21: 4 } })

    expect([...drives.keys()]).toEqual([keyOf('5')])
    expect(problems).toEqual([`turnout.json: ${problem}`])
  })

  it('reports a symbol that two turnouts have', () => {
    const doubled = new Map([
      ['a', '2'],
      ['b', '2']
    ])

    const { drives, problems } = parseTurnoutDrives(
      { turnouts: { '2': { z21: 1 } } },
      doubled,
      ADDRESSES
    )

    expect(drives.size).toBe(0)
    expect(problems).toEqual([
      'turnout.json: more than one turnout is marked 2'
    ])
  })

  it('leaves out every turnout that shares an address, reporting them once', () => {
    const { drives, problems } = parse({
      '2': { z21: 1 },
      '3': { z21: 2 },
      '5': { z21: 1 }
    })

    expect([...drives.keys()]).toEqual([keyOf('3')])
    expect(problems).toEqual([
      'turnout.json: turnouts 2, 5 share the z21 address 1'
    ])
  })
})

const ROUTE = '<F -> E -> C -> A>'

describe('parseTurnoutRoutes', () => {
  const { drives } = parseTurnoutDrives(FILE, turnouts, ADDRESSES)
  const parseRoutes = (entries: unknown) =>
    parseTurnoutRoutes({ routes: entries }, turnouts, drives, topology.routes)

  it('turns the positions of a route into moves of z21 turnouts', () => {
    const { routeMoves, problems } = parseRoutes({
      [ROUTE]: { '3': 'straight', '4': 'diverging' }
    })

    expect(problems).toEqual([])
    expect(routeMoves).toEqual(
      new Map([
        [
          ROUTE,
          [
            { address: 2, position: 'A' },
            { address: 3, position: 'B' }
          ]
        ]
      ])
    )
  })

  it.each([[null], [[]], [{}], [{ routes: [] }]])(
    'reports a file of the wrong shape: %j',
    file => {
      const { routeMoves, problems } = parseTurnoutRoutes(
        file,
        turnouts,
        drives,
        topology.routes
      )

      expect(routeMoves.size).toBe(0)
      expect(problems).toEqual([
        'turnout-routes.json: it has no "routes" object'
      ])
    }
  )

  it.each([
    [
      { '<A -> Z>': { '3': 'straight' } },
      'the desk cannot lock a route <A -> Z>'
    ],
    [{ [ROUTE]: null }, `route ${ROUTE} lists no turnouts`]
  ])('leaves out the route %j', (entries, problem) => {
    const { routeMoves, problems } = parseRoutes(entries)

    expect(routeMoves.size).toBe(0)
    expect(problems).toEqual([`turnout-routes.json: ${problem}`])
  })

  it.each([
    ['1', 'straight', 'is not mapped in turnout.json'],
    ['9', 'straight', 'is not mapped in turnout.json'],
    ['5', 'straight', 'is not on that route'],
    ['4', 'left', 'is neither straight nor diverging']
  ])('leaves out turnout %s set %s', (symbol, position, problem) => {
    const { routeMoves, problems } = parseRoutes({
      [ROUTE]: { [symbol]: position, '3': 'straight' }
    })

    expect(routeMoves.get(ROUTE)).toEqual([{ address: 2, position: 'A' }])
    expect(problems).toEqual([
      `turnout-routes.json: turnout ${symbol} of route ${ROUTE} ${problem}`
    ])
  })
})

describe('fetchTurnoutSetup', () => {
  const answers = (responses: Record<string, Response>) =>
    vi.fn(
      async (url: string) =>
        responses[url] ?? new Response(null, { status: 404 })
    )
  const files = (routesResponse?: Response) =>
    answers({
      [TURNOUTS_URL]: Response.json(FILE),
      [SERVER_CONFIG_URL]: Response.json({ turnouts: ADDRESSES }),
      ...(routesResponse && { [TURNOUT_ROUTES_URL]: routesResponse })
    })

  it('reads the moves of the routes', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      files(Response.json({ routes: { [ROUTE]: { '4': 'straight' } } }))
    )

    expect(setup?.routeMoves.get(ROUTE)).toEqual([
      { address: 3, position: 'A' }
    ])
    expect(setup?.problems).toEqual([])
  })

  it('keeps the clicks when the routes file is broken', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      files(
        Response.json(
          { error: 'Invalid turnout routes file: oops' },
          { status: 500 }
        )
      )
    )

    expect(setup?.drives.size).toBe(4)
    expect(setup?.routeMoves.size).toBe(0)
    expect(setup?.problems).toEqual(['Invalid turnout routes file: oops'])
  })

  it('keeps the clicks when the server does not answer for the routes', async () => {
    const answer = files()
    const setup = await fetchTurnoutSetup(topology, async url => {
      if (url === TURNOUT_ROUTES_URL) {
        throw new Error('offline')
      }
      return answer(url)
    })

    expect(setup?.drives.size).toBe(4)
    expect(setup?.routeMoves.size).toBe(0)
    expect(setup?.problems).toEqual([
      'turnout-routes.json: the server did not answer'
    ])
  })

  it('reads the file and the addresses the server drives', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      answers({
        [TURNOUTS_URL]: Response.json(FILE),
        [SERVER_CONFIG_URL]: Response.json({ turnouts: ADDRESSES })
      })
    )

    expect(setup?.drives.size).toBe(4)
    expect(setup?.problems).toEqual([])
  })

  it('is undefined without a turnout file', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      answers({ [TURNOUTS_URL]: new Response(null, { status: 404 }) })
    )

    expect(setup).toBeUndefined()
  })

  it('reports what the server says about a broken file', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      answers({
        [TURNOUTS_URL]: Response.json(
          { error: 'Invalid turnout file: oops' },
          { status: 500 }
        )
      })
    )

    expect(setup?.problems).toEqual(['Invalid turnout file: oops'])
  })

  it('reports a server that does not list its turnouts', async () => {
    const setup = await fetchTurnoutSetup(
      topology,
      answers({
        [TURNOUTS_URL]: Response.json(FILE),
        [SERVER_CONFIG_URL]: new Response(null, { status: 500 })
      })
    )

    expect(setup?.drives.size).toBe(0)
    expect(setup?.problems).toEqual([
      'turnout.json: the server did not say which turnouts it drives'
    ])
  })

  it('reports a server that does not answer', async () => {
    const setup = await fetchTurnoutSetup(topology, async () => {
      throw new Error('offline')
    })

    expect(setup?.problems).toEqual(['turnout.json: the server did not answer'])
  })
})
