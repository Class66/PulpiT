import { describe, expect, it } from 'vitest'
import { positionOf, TURNOUT_MOVE_MS } from '../tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import { initialSrkState } from './srk-state.ts'
import { advance, nextDueAt } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1 = { column: 4, row: 3 }
const TURNOUT_2 = { column: 14, row: 3 }

// Turnout 1 thrown at 0 and turnout 2 at 400.
function twoMoving() {
  const first = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
  return pressTile(first, TOPOLOGY, TURNOUT_2, 400)
}

describe('advance', () => {
  it('changes nothing before the points are due', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    expect(advance(moving, TURNOUT_MOVE_MS - 1)).toBe(moving)
  })

  it('lets the points arrive when they are due', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    const arrived = advance(moving, TURNOUT_MOVE_MS)
    expect(arrived.turnouts.get('4,3')).toEqual({
      pressed: true,
      moving: false
    })
    expect(arrived.turnoutsArriveAt.size).toBe(0)
  })

  it('lets each turnout arrive at its own time', () => {
    const state = advance(twoMoving(), TURNOUT_MOVE_MS)
    expect(positionOf(state.turnouts, '4,3').moving).toBe(false)
    expect(positionOf(state.turnouts, '14,3').moving).toBe(true)
  })
})

describe('nextDueAt', () => {
  it('is undefined while nothing is pending', () => {
    expect(nextDueAt(initialSrkState())).toBeUndefined()
  })

  it('is the earliest arrival', () => {
    const state = twoMoving()
    expect(nextDueAt(state)).toBe(TURNOUT_MOVE_MS)
    expect(nextDueAt(advance(state, TURNOUT_MOVE_MS))).toBe(
      400 + TURNOUT_MOVE_MS
    )
  })
})
