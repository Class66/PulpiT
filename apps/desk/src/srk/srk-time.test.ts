import { describe, expect, it } from 'vitest'
import {
  positionOf,
  TURNOUT_MOVE_MS
} from '@pulpit/layout/tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import {
  initialSrkState,
  SIGNAL_DELAY_MS,
  SUBSTITUTE_FLASH_MS
} from './srk-state.ts'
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
    expect(advance(moving, TOPOLOGY, TURNOUT_MOVE_MS - 1)).toBe(moving)
  })

  it('lets the points arrive when they are due', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    const arrived = advance(moving, TOPOLOGY, TURNOUT_MOVE_MS)
    expect(arrived.turnouts.get('4,3')).toEqual({
      pressed: true,
      moving: false
    })
    expect(arrived.turnoutsArriveAt.size).toBe(0)
  })

  it('lets each turnout arrive at its own time', () => {
    const state = advance(twoMoving(), TOPOLOGY, TURNOUT_MOVE_MS)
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
    expect(nextDueAt(advance(state, TOPOLOGY, TURNOUT_MOVE_MS))).toBe(
      400 + TURNOUT_MOVE_MS
    )
  })
})

const GREEN_A = { column: 1, row: 3 }
const SZ_A = { column: 5, row: 1 }

describe('advance on signals', () => {
  it('shows a command only after SIGNAL_DELAY_MS', () => {
    const given = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 100)
    expect(advance(given, TOPOLOGY, 100 + SIGNAL_DELAY_MS - 1)).toBe(given)
    expect(advance(given, TOPOLOGY, 100 + SIGNAL_DELAY_MS).shown.get('A')).toBe(
      'proceed'
    )
  })

  it('flashes the substitute aspect from the moment it is shown', () => {
    const given = pressTile(initialSrkState(), TOPOLOGY, SZ_A, 0)
    const shown = advance(given, TOPOLOGY, SIGNAL_DELAY_MS)
    expect(shown.isFlashWhite).toBe(true)
    expect(nextDueAt(shown)).toBe(SIGNAL_DELAY_MS + SUBSTITUTE_FLASH_MS)
    const next = advance(shown, TOPOLOGY, SIGNAL_DELAY_MS + SUBSTITUTE_FLASH_MS)
    expect(next.isFlashWhite).toBe(false)
    expect(
      advance(next, TOPOLOGY, SIGNAL_DELAY_MS + 2 * SUBSTITUTE_FLASH_MS)
        .isFlashWhite
    ).toBe(true)
  })

  it('catches up with flashes that fell due while nobody advanced', () => {
    const given = pressTile(initialSrkState(), TOPOLOGY, SZ_A, 0)
    const state = advance(
      given,
      TOPOLOGY,
      SIGNAL_DELAY_MS + 5 * SUBSTITUTE_FLASH_MS
    )
    expect(state.isFlashWhite).toBe(false)
    expect(state.flashAt).toBe(SIGNAL_DELAY_MS + 6 * SUBSTITUTE_FLASH_MS)
  })

  it('stops flashing when the substitute signal shows stop', () => {
    const shown = advance(
      pressTile(initialSrkState(), TOPOLOGY, SZ_A, 0),
      TOPOLOGY,
      SIGNAL_DELAY_MS
    )
    const stopped = pressTile(shown, TOPOLOGY, SZ_A, 1100)
    const state = advance(stopped, TOPOLOGY, 1100 + SIGNAL_DELAY_MS)
    expect(state.shown.size).toBe(0)
    expect(state.flashAt).toBeUndefined()
    expect(state.isFlashWhite).toBe(false)
    expect(nextDueAt(state)).toBeUndefined()
  })

  it('waits for the earliest due time among points, signals and flashing', () => {
    const state = pressTile(
      pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0),
      TOPOLOGY,
      TURNOUT_1,
      200
    )
    expect(nextDueAt(state)).toBe(SIGNAL_DELAY_MS)
    expect(nextDueAt(advance(state, TOPOLOGY, SIGNAL_DELAY_MS))).toBe(
      200 + TURNOUT_MOVE_MS
    )
  })
})
