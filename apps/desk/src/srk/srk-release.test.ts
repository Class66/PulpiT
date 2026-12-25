import { describe, expect, it } from 'vitest'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { pressTile } from './srk-commands.ts'
import { initialSrkState, SIGNAL_DELAY_MS, type SrkState } from './srk-state.ts'
import { srkTileStates } from './srk-tile-states.ts'
import { advance } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const GREEN_A: Cell = { column: 1, row: 3 }
const GREEN_D: Cell = { column: 12, row: 3 }
const TM2: Cell = { column: 14, row: 5 }
const TURNOUT_1: Cell = { column: 4, row: 3 }
const RELEASE_A: Cell = { column: 1, row: 1 }
const RELEASE_TM2: Cell = { column: 16, row: 7 }
const RELEASE_D: Cell = { column: 15, row: 1 }

function indexOf(name: string): number {
  const index = TOPOLOGY.routes.findIndex(route => route.name === name)
  expect(index).toBeGreaterThanOrEqual(0)
  return index
}
const A_TO_D = indexOf('<A -> B -> D)')
const A_TO_F = indexOf('<A -> B -> D -> F>')
const TM2_TO_BUFFER = indexOf('<Tm2 -> Tm1 -> buffer) shunting')

// Presses the cells, each at its time, advancing to it first.
function run(steps: readonly (readonly [Cell, number])[]): SrkState {
  return steps.reduce(
    (state, [cell, at]) =>
      pressTile(advance(state, TOPOLOGY, at), TOPOLOGY, cell, at),
    initialSrkState()
  )
}

describe('releasing a route', () => {
  it('releases the route once its signal is back at stop, and turns the lamp off', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [RELEASE_A, 2000 + SIGNAL_DELAY_MS]
    ])
    expect(state.lockedRoutes.size).toBe(0)
    expect(state.lamps.has('A')).toBe(false)
    expect(state.notice).toBeUndefined()
    const states = srkTileStates(state, TOPOLOGY)
    expect(states.get('1,1')?.pressed).toBe(false)
    expect(states.get('5,3')).toEqual(
      srkTileStates(initialSrkState(), TOPOLOGY).get('5,3')
    )
  })

  it('keeps the position of a turnout and shows its branch set', () => {
    const state = run([
      [TURNOUT_1, 0],
      [GREEN_A, 1500],
      [GREEN_A, 4000],
      [RELEASE_A, 5000]
    ])
    expect(state.lockedRoutes.size).toBe(0)
    expect(srkTileStates(state, TOPOLOGY).get('4,3')).toMatchObject({
      routeStraightState: 'off',
      routeDiagonalState: 'set',
      pressed: true
    })
  })

  it('refuses while the signal still shows proceed', () => {
    const state = run([
      [GREEN_A, 0],
      [RELEASE_A, 2000]
    ])
    expect([...state.lockedRoutes]).toEqual([A_TO_D])
    expect(state.notice).toBe('Signal A does not show stop yet')
    expect(state.lamps.has('A')).toBe(true)
  })

  it('refuses while the signal still shows proceed after stop was set', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [RELEASE_A, 2500]
    ])
    expect([...state.lockedRoutes]).toEqual([A_TO_D])
    expect(state.notice).toBe('Signal A does not show stop yet')
  })

  it('releases a route with two signals only when both show stop', () => {
    const onlyA = run([
      [GREEN_D, 0],
      [GREEN_A, 200],
      [GREEN_A, 5000],
      [RELEASE_A, 7000]
    ])
    expect([...onlyA.lockedRoutes]).toEqual([A_TO_F])
    expect(onlyA.notice).toBe('Signal D does not show stop yet')
    const both = run([
      [GREEN_D, 0],
      [GREEN_A, 200],
      [GREEN_A, 5000],
      [GREEN_D, 5100],
      [RELEASE_A, 7000]
    ])
    expect(both.lockedRoutes.size).toBe(0)
  })

  it('lists every signal that does not show stop yet', () => {
    const state = run([
      [GREEN_D, 0],
      [GREEN_A, 200],
      [RELEASE_A, 5000]
    ])
    expect(state.notice).toBe('Signals A, D do not show stop yet')
  })

  it('releases a shunting route from its shunting signal', () => {
    const state = run([
      [TM2, 0],
      [TM2, 3000],
      [RELEASE_TM2, 3000 + SIGNAL_DELAY_MS]
    ])
    expect(state.lockedRoutes.size).toBe(0)
    expect(state.lamps.has('Tm2')).toBe(false)
  })

  it('releases only the route that starts at the signal', () => {
    const state = run([
      [GREEN_A, 0],
      [TM2, 100],
      [GREEN_A, 3000],
      [RELEASE_A, 4000]
    ])
    expect([...state.lockedRoutes]).toEqual([TM2_TO_BUFFER])
  })

  it('does nothing with the release button of a signal that has no lamp lit', () => {
    expect(run([[RELEASE_D, 0]])).toEqual(initialSrkState())
  })

  it('lets the route lock again after the release', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [RELEASE_A, 3000],
      [GREEN_A, 4000]
    ])
    expect(state.lockAt.size).toBe(1)
    expect([...advance(state, TOPOLOGY, 6000).lockedRoutes]).toEqual([A_TO_D])
  })

  it('lets a turnout of the released route be thrown', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_A, 2000],
      [RELEASE_A, 3000],
      [TURNOUT_1, 3100]
    ])
    expect(state.notice).toBeUndefined()
    expect(state.turnoutsArriveAt.size).toBe(1)
  })

  it('releases a route with two signals by the button of any of them, turning every lamp off', () => {
    const steps = [
      [GREEN_D, 0],
      [GREEN_A, 200],
      [GREEN_A, 5000],
      [GREEN_D, 5100]
    ] as const
    for (const release of [RELEASE_A, RELEASE_D]) {
      const state = run([...steps, [release, 7000]])
      expect(state.lockedRoutes.size).toBe(0)
      expect(state.lamps.size).toBe(0)
    }
  })

  it('refuses the button of the second signal while the first still shows proceed', () => {
    const state = run([
      [GREEN_D, 0],
      [GREEN_A, 200],
      [RELEASE_D, 5000]
    ])
    expect([...state.lockedRoutes]).toEqual([A_TO_F])
    expect(state.notice).toBe('Signals A, D do not show stop yet')
  })

  it('releases the route that replaced a shorter one as a whole', () => {
    const state = run([
      [GREEN_A, 0],
      [GREEN_D, 2000],
      [GREEN_A, 5000],
      [GREEN_D, 5100],
      [RELEASE_D, 7000]
    ])
    expect(state.lockedRoutes.size).toBe(0)
    expect(state.lamps.size).toBe(0)
  })
})
