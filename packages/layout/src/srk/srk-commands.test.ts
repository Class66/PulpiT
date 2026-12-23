import { describe, expect, it } from 'vitest'
import { TURNOUT_MOVE_MS } from '../tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import { initialSrkState } from './srk-state.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1 = { column: 4, row: 3 }
const TURNOUT_2 = { column: 14, row: 3 }
const GREEN_A = { column: 1, row: 3 }

describe('pressTile', () => {
  it('throws a turnout at once and lets the points move for TURNOUT_MOVE_MS', () => {
    const state = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 500)
    expect(state.turnouts.get('4,3')).toEqual({ pressed: true, moving: true })
    expect(state.turnoutsArriveAt).toEqual(
      new Map([['4,3', 500 + TURNOUT_MOVE_MS]])
    )
  })

  it('ignores a turnout while its points move', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    expect(pressTile(moving, TOPOLOGY, TURNOUT_1, 500)).toBe(moving)
  })

  it('throws another turnout while the first one moves', () => {
    const first = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    const both = pressTile(first, TOPOLOGY, TURNOUT_2, 400)
    expect(both.turnoutsArriveAt).toEqual(
      new Map([
        ['4,3', TURNOUT_MOVE_MS],
        ['14,3', 400 + TURNOUT_MOVE_MS]
      ])
    )
  })

  it('does nothing yet for the other buttons and for tiles without one', () => {
    const state = initialSrkState()
    expect(pressTile(state, TOPOLOGY, GREEN_A, 0)).toBe(state)
    expect(pressTile(state, TOPOLOGY, { column: 0, row: 0 }, 0)).toBe(state)
  })
})
