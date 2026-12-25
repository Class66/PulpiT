import { describe, expect, it } from 'vitest'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { TURNOUT_MOVE_MS } from '@pulpit/layout/tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import {
  initialSrkState,
  ROUTE_LOCK_DELAY_MS,
  type SrkState
} from './srk-state.ts'
import { srkTileStates } from './srk-tile-states.ts'
import { advance, nextDueAt } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const GREEN_A: Cell = { column: 1, row: 3 }
const WHITE_A: Cell = { column: 0, row: 3 }
const GREEN_B: Cell = { column: 6, row: 3 }
const GREEN_D: Cell = { column: 12, row: 3 }
const GREEN_F: Cell = { column: 17, row: 3 }
const WHITE_E: Cell = { column: 10, row: 4 }
const SZ_A: Cell = { column: 5, row: 1 }
const SZ_B: Cell = { column: 6, row: 1 }
const TM2: Cell = { column: 14, row: 5 }
const TURNOUT_1: Cell = { column: 4, row: 3 }
const TURNOUT_2: Cell = { column: 14, row: 3 }

// The routes by name, so the tests do not depend on their order in the file.
function indexOf(name: string): number {
  const index = TOPOLOGY.routes.findIndex(route => route.name === name)
  expect(index).toBeGreaterThanOrEqual(0)
  return index
}
const A_TO_D = indexOf('<A -> B -> D)')
const A_TO_F = indexOf('<A -> B -> D -> F>')
const A_TO_E = indexOf('<A -> C -> E)')
const A_TO_BUFFER = indexOf('<A -> C -> E -> Tm3 -> buffer) shunting')
const E_TO_BUFFER = indexOf('<E -> Tm3 -> buffer) shunting')
const TM2_TO_BUFFER = indexOf('<Tm2 -> Tm1 -> buffer) shunting')

// Presses the cells, each at its time, advancing to it first.
function run(steps: readonly (readonly [Cell, number])[]): SrkState {
  return steps.reduce(
    (state, [cell, at]) =>
      pressTile(advance(state, TOPOLOGY, at), TOPOLOGY, cell, at),
    initialSrkState()
  )
}

function lockedAt(state: SrkState, at: number): number[] {
  return [...advance(state, TOPOLOGY, at).lockedRoutes]
}

describe('locking a route', () => {
  it('locks ROUTE_LOCK_DELAY_MS after the signal has its command, together with the signal', () => {
    const state = run([[GREEN_A, 0]])
    expect(lockedAt(state, ROUTE_LOCK_DELAY_MS - 1)).toEqual([])
    const locked = advance(state, TOPOLOGY, ROUTE_LOCK_DELAY_MS)
    expect([...locked.lockedRoutes]).toEqual([A_TO_D])
    expect(locked.shown.get('A')).toBe('proceed')
    expect(locked.lockAt.size).toBe(0)
  })

  it('draws the tiles of the route locked, from C4 to M4', () => {
    const states = srkTileStates(
      advance(run([[GREEN_A, 0]]), TOPOLOGY, ROUTE_LOCK_DELAY_MS),
      TOPOLOGY
    )
    for (let column = 2; column <= 12; column += 1) {
      const state = states.get(`${column},3`)
      const isLocked =
        state?.routeStraightState === 'locked' ||
        state?.routeDiagonalState === 'locked'
      expect(isLocked, `${column},3`).toBe(true)
    }
    expect(states.get('4,3')).toMatchObject({
      routeStraightState: 'locked',
      routeDiagonalState: 'off',
      pressed: false
    })
    expect(states.get('13,3')?.routeStraightState).not.toBe('locked')
  })

  it('locks a route over a diverging turnout once the points have arrived', () => {
    const state = run([
      [TURNOUT_1, 0],
      [GREEN_A, 100]
    ])
    expect(state.lockAt.size).toBe(0)
    const arrived = advance(state, TOPOLOGY, TURNOUT_MOVE_MS)
    expect(arrived.lockAt).toEqual(
      new Map([[A_TO_E, TURNOUT_MOVE_MS + ROUTE_LOCK_DELAY_MS]])
    )
    expect(lockedAt(state, TURNOUT_MOVE_MS + ROUTE_LOCK_DELAY_MS - 1)).toEqual(
      []
    )
    const locked = advance(
      state,
      TOPOLOGY,
      TURNOUT_MOVE_MS + ROUTE_LOCK_DELAY_MS
    )
    expect([...locked.lockedRoutes]).toEqual([A_TO_E])
    expect(srkTileStates(locked, TOPOLOGY).get('4,3')).toMatchObject({
      routeStraightState: 'off',
      routeDiagonalState: 'locked',
      pressed: true
    })
  })

  it('is cancelled by a turnout thrown within the delay, and starts over for the other route', () => {
    const state = run([
      [GREEN_A, 0],
      [TURNOUT_1, 500]
    ])
    expect(state.lockAt.size).toBe(0)
    expect(lockedAt(state, 5000)).toEqual([A_TO_E])
    expect(nextDueAt(advance(state, TOPOLOGY, 500 + TURNOUT_MOVE_MS))).toBe(
      500 + TURNOUT_MOVE_MS + ROUTE_LOCK_DELAY_MS
    )
  })

  it('is cancelled by a command taken back within the delay', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 400]
    ])
    expect(state.lockAt.size).toBe(0)
    expect(lockedAt(state, 5000)).toEqual([])
  })

  it('keeps its start time while it stays met', () => {
    const state = run([
      [GREEN_A, 0],
      [TURNOUT_2, 300]
    ])
    expect(state.lockAt.get(A_TO_D)).toBe(ROUTE_LOCK_DELAY_MS)
  })

  it('gives no command while an opposing signal on its tiles has one', () => {
    const before = run([
      [GREEN_B, 0],
      [GREEN_A, 100]
    ])
    expect(before.notice).toBe('No route for signal A')
    expect(before.commands).toEqual(new Map([['B', 'proceed']]))
    expect(lockedAt(before, 5000)).toEqual([])
    const after = run([
      [GREEN_A, 0],
      [GREEN_B, 300]
    ])
    expect(after.notice).toBe('No route for signal B')
    expect(after.commands).toEqual(new Map([['A', 'proceed']]))
    expect(lockedAt(after, 5000)).toEqual([A_TO_D])
  })

  it('gives no command while an opposing signal on its tiles shows the substitute signal', () => {
    const state = run([
      [SZ_B, 0],
      [GREEN_A, 10]
    ])
    expect(state.commands).toEqual(new Map([['B', 'substitute']]))
    expect(state.notice).toBe('No route for signal A')
    expect(lockedAt(state, 5000)).toEqual([])
  })

  it('gives the command once the opposing signal is back at stop', () => {
    const state = run([
      [GREEN_B, 0],
      [GREEN_B, 100],
      [GREEN_A, 500]
    ])
    expect([...state.lockAt]).toEqual([[A_TO_D, 500 + ROUTE_LOCK_DELAY_MS]])
  })

  it('locks a route with two signals only when both have their commands', () => {
    const first = run([[GREEN_D, 0]])
    expect(first.lockAt.size).toBe(0)
    const both = run([
      [GREEN_D, 0],
      [GREEN_A, 200]
    ])
    // A_TO_F needs A and D, A_TO_D only A: the one with more signals wins.
    expect([...both.lockAt.keys()]).toEqual([A_TO_F])
    expect(lockedAt(both, 5000)).toEqual([A_TO_F])
  })

  it('gives no command for a route over a locked tile that does not continue it', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_F, 2000]
    ])
    expect(state.notice).toBe('No route for signal F')
    expect(state.commands.has('F')).toBe(false)
    expect(lockedAt(state, 9000)).toEqual([A_TO_D])
  })

  it('replaces a locked route with the longer one that continues it', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_D, 2000]
    ])
    expect(state.notice).toBeUndefined()
    expect(state.lockedRoutes).toEqual(new Set([A_TO_D]))
    expect(lockedAt(state, 2000 + ROUTE_LOCK_DELAY_MS - 1)).toEqual([A_TO_D])
    expect(lockedAt(state, 2000 + ROUTE_LOCK_DELAY_MS)).toEqual([A_TO_F])
  })

  it('takes the command of the longer route, but locks it only once every signal has its command', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [GREEN_D, 3500]
    ])
    expect(state.commands).toEqual(new Map([['D', 'proceed']]))
    expect(lockedAt(state, 9000)).toEqual([A_TO_D])
    const again = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [GREEN_D, 3500],
      [GREEN_A, 4000]
    ])
    expect(lockedAt(again, 9000)).toEqual([A_TO_F])
  })

  it('locks the longest shunting route whichever of its signals is set last', () => {
    const aFirst = run([
      [TURNOUT_1, 0],
      [WHITE_A, 100],
      [WHITE_E, 3000]
    ])
    expect(lockedAt(aFirst, 9000)).toEqual([A_TO_BUFFER])
    const eFirst = run([
      [TURNOUT_1, 0],
      [WHITE_E, 100],
      [WHITE_A, 3000]
    ])
    expect(lockedAt(eFirst, 3000 - 1)).toEqual([E_TO_BUFFER])
    expect(lockedAt(eFirst, 9000)).toEqual([A_TO_BUFFER])
  })

  it('locks routes without a common tile independently', () => {
    const state = run([
      [GREEN_A, 0],
      [TM2, 200]
    ])
    expect(new Set(lockedAt(state, 5000))).toEqual(
      new Set([A_TO_D, TM2_TO_BUFFER])
    )
  })

  it('does not lock for the substitute signal', () => {
    const state = run([[SZ_A, 0]])
    expect(lockedAt(state, 5000)).toEqual([])
  })

  it('does not replace a locked route with another one over the same tiles', () => {
    const copies = routes.routes
      .filter(route => route.name === '<A -> B -> D)')
      .map(route => ({ ...route, name: 'A to D again' }))
    expect(copies).toHaveLength(1)
    const twice = buildSrkTopology(layout, {
      ...routes,
      routes: [...routes.routes, ...copies]
    })
    const state = advance(
      pressTile(initialSrkState(), twice, GREEN_A, 0),
      twice,
      5000
    )
    expect([...state.lockedRoutes]).toEqual([A_TO_D])
    expect(nextDueAt(state)).toBeUndefined()
  })
})

describe('restrictions on a locked route', () => {
  const locked = advance(run([[GREEN_A, 0]]), TOPOLOGY, 2000)

  it('does not throw a turnout of the route', () => {
    const refused = pressTile(locked, TOPOLOGY, TURNOUT_1, 2100)
    expect(refused.notice).toBe('Turnout 1 is on a locked route')
    expect(refused.turnouts).toBe(locked.turnouts)
    expect(refused.turnoutsArriveAt).toBe(locked.turnoutsArriveAt)
  })

  it('gives no command to a signal that is not one of the route', () => {
    expect(pressTile(locked, TOPOLOGY, GREEN_B, 2100).notice).toBe(
      'Signal B is on a locked route'
    )
  })

  it('refuses a different aspect and the substitute signal of its own signal', () => {
    const stopped = advance(
      pressTile(locked, TOPOLOGY, GREEN_A, 2100),
      TOPOLOGY,
      3200
    )
    for (const cell of [WHITE_A, SZ_A]) {
      expect(pressTile(stopped, TOPOLOGY, cell, 3300).notice).toBe(
        'Signal A is on a locked route'
      )
    }
  })

  it('lets the signal of the route stop and give the same aspect again', () => {
    const stopping = pressTile(locked, TOPOLOGY, GREEN_A, 2100)
    expect(stopping.commands.size).toBe(0)
    const again = pressTile(
      advance(stopping, TOPOLOGY, 3200),
      TOPOLOGY,
      GREEN_A,
      3200
    )
    expect(again.commands.get('A')).toBe('proceed')
    expect(again.notice).toBeUndefined()
  })

  it('keeps the route locked when its signal is set to stop', () => {
    const stopped = advance(
      pressTile(locked, TOPOLOGY, GREEN_A, 2100),
      TOPOLOGY,
      9000
    )
    expect([...stopped.lockedRoutes]).toEqual([A_TO_D])
  })
})
