import { describe, expect, it } from 'vitest'
import { TURNOUT_MOVE_MS } from '@pulpit/layout/tile/turnout-position.ts'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { pressTile, setTurnouts } from './srk-commands.ts'
import { initialSrkState, SIGNAL_DELAY_MS } from './srk-state.ts'
import { advance } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1 = { column: 4, row: 3 }
const TURNOUT_2 = { column: 14, row: 3 }
const TURNOUT_4 = { column: 14, row: 4 }
const GREEN_A: Cell = { column: 1, row: 3 }
const GREEN_B: Cell = { column: 6, row: 3 }
const GREEN_C: Cell = { column: 6, row: 4 }
const GREEN_D: Cell = { column: 12, row: 3 }
const WHITE_D: Cell = { column: 11, row: 3 }
const WHITE_C: Cell = { column: 7, row: 4 }
const WHITE_A: Cell = { column: 0, row: 3 }
const SZ_A: Cell = { column: 5, row: 1 }
const RELEASE_A: Cell = { column: 1, row: 1 }
const GREEN_F: Cell = { column: 17, row: 3 }
const TM1: Cell = { column: 12, row: 6 }
const RELEASE_TM1: Cell = { column: 15, row: 7 }

describe('setTurnouts', () => {
  const straight = new Set<string>()

  const thrown = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)

  it('throws the turnouts that are to lie diverging', () => {
    const state = setTurnouts(
      initialSrkState(),
      TOPOLOGY,
      new Set(['4,3']),
      500
    )

    expect(state.turnouts).toEqual(
      new Map([['4,3', { pressed: true, moving: true }]])
    )
    expect(state.turnoutsArriveAt).toEqual(
      new Map([['4,3', 500 + TURNOUT_MOVE_MS]])
    )
  })

  it('throws the diverging turnouts back, those that still move included', () => {
    const state = setTurnouts(thrown, TOPOLOGY, straight, 500)

    expect(state.turnouts.get('4,3')).toEqual({ pressed: false, moving: true })
    expect(state.turnoutsArriveAt).toEqual(
      new Map([['4,3', 500 + TURNOUT_MOVE_MS]])
    )
  })

  it('changes nothing when every turnout lies as it should', () => {
    const state = initialSrkState()

    expect(setTurnouts(state, TOPOLOGY, straight, 0)).toBe(state)
  })

  it('is refused once a signal has a command', () => {
    const state = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0)

    expect(setTurnouts(state, TOPOLOGY, straight, 0)).toEqual({
      ...state,
      notice: 'Turnouts cannot be set while a signal is not at stop'
    })
  })

  it('is refused while a signal set back to stop still shows its aspect', () => {
    const state = {
      ...initialSrkState(),
      shown: new Map([['A', 'substitute' as const]])
    }

    expect(setTurnouts(state, TOPOLOGY, straight, 0).notice).toBe(
      'Turnouts cannot be set while a signal is not at stop'
    )
  })

  it('is refused while a route is locked', () => {
    const locked = advance(
      pressTile(thrown, TOPOLOGY, GREEN_A, 0),
      TOPOLOGY,
      5000
    )
    expect(locked.lockedRoutes.size).toBe(1)
    expect(locked.turnouts.get('4,3')?.pressed).toBe(true)

    const state = setTurnouts(locked, TOPOLOGY, straight, 5000)

    expect(state).toEqual({
      ...locked,
      notice: 'Turnouts cannot be set while a route is locked'
    })
  })
})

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

  it('does nothing on a tile without a button', () => {
    const state = initialSrkState()
    expect(pressTile(state, TOPOLOGY, { column: 0, row: 0 }, 0)).toBe(state)
  })
})

function press(cells: readonly Cell[], times: readonly number[]) {
  return cells.reduce(
    (state, cell, index) =>
      pressTile(
        advance(state, TOPOLOGY, times[index]),
        TOPOLOGY,
        cell,
        times[index]
      ),
    initialSrkState()
  )
}

describe('pressTile on signals', () => {
  it('gives the command at once, lights the release lamp and shows it after SIGNAL_DELAY_MS', () => {
    const state = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 100)
    expect(state.commands.get('A')).toBe('proceed')
    expect(state.shown.has('A')).toBe(false)
    expect(state.shownAt.get('A')).toBe(100 + SIGNAL_DELAY_MS)
    expect(state.lamps.has('A')).toBe(true)
    expect(advance(state, TOPOLOGY, 100 + SIGNAL_DELAY_MS).shown.get('A')).toBe(
      'proceed'
    )
  })

  it('gives shunting from the white button and from a shunting signal, and lights their lamps', () => {
    const white = pressTile(initialSrkState(), TOPOLOGY, WHITE_A, 0)
    expect(white.commands.get('A')).toBe('shunting')
    expect(white.lamps.has('A')).toBe(true)
    const shunting = pressTile(initialSrkState(), TOPOLOGY, TM1, 0)
    expect(shunting.commands.get('Tm1')).toBe('shunting')
    expect(shunting.lamps.has('Tm1')).toBe(true)
  })

  it('gives the substitute command without lighting the release lamp', () => {
    const state = pressTile(initialSrkState(), TOPOLOGY, SZ_A, 0)
    expect(state.commands.get('A')).toBe('substitute')
    expect(state.lamps.size).toBe(0)
  })

  it('takes the command back with the next press, keeping the lamp', () => {
    const state = press([GREEN_A, GREEN_A], [0, 5000])
    expect(state.commands.size).toBe(0)
    expect(state.lamps.has('A')).toBe(true)
  })

  it('takes a command back within SIGNAL_DELAY_MS so that nothing changes on the signal', () => {
    const state = press([GREEN_A, GREEN_A], [0, 400])
    expect(state.shownAt.size).toBe(0)
    expect(advance(state, TOPOLOGY, 5000).shown.size).toBe(0)
  })

  it('shows stop again SIGNAL_DELAY_MS after the second press', () => {
    const state = press([GREEN_A, GREEN_A], [0, 3000])
    expect(state.shown.get('A')).toBe('proceed')
    expect(state.shownAt.get('A')).toBe(3000 + SIGNAL_DELAY_MS)
    expect(advance(state, TOPOLOGY, 4000).shown.size).toBe(0)
  })

  it('shows the command again when pressed while the signal is going to stop', () => {
    const state = press([GREEN_A, GREEN_A, GREEN_A], [0, 3000, 3400])
    expect(state.commands.get('A')).toBe('proceed')
    expect(state.shownAt.size).toBe(0)
  })

  it('refuses another button of a signal that has a command', () => {
    const given = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0)
    for (const cell of [WHITE_A, SZ_A]) {
      const refused = pressTile(given, TOPOLOGY, cell, 10)
      expect(refused).toEqual({
        ...given,
        notice: 'Signal A is already set; set it to stop first'
      })
    }
  })

  it('refuses a new command until the signal shows stop', () => {
    // C proceeds only on <F -> E -> C -> A>, over turnouts 1, 2 and 4 diverging.
    const state = press(
      [TURNOUT_1, TURNOUT_2, TURNOUT_4, GREEN_C, GREEN_C],
      [0, 0, 0, 100, 3000]
    )
    expect(state.shown.get('C')).toBe('proceed')
    expect(pressTile(state, TOPOLOGY, WHITE_C, 3500).notice).toBe(
      'Signal C has not shown stop yet'
    )
    expect(
      pressTile(
        advance(state, TOPOLOGY, 4000),
        TOPOLOGY,
        WHITE_C,
        4000
      ).commands.get('C')
    ).toBe('shunting')
  })

  it('clears the notice with the next successful press', () => {
    const refused = pressTile(
      pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0),
      TOPOLOGY,
      WHITE_A,
      10
    )
    expect(pressTile(refused, TOPOLOGY, TURNOUT_1, 20).notice).toBeUndefined()
  })

  it('returns the same state for a refusal that repeats', () => {
    const given = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0)
    const refused = pressTile(given, TOPOLOGY, WHITE_A, 10)
    expect(pressTile(refused, TOPOLOGY, WHITE_A, 20)).toBe(refused)
  })

  it('operates signals independently', () => {
    const state = press([GREEN_A, GREEN_F], [0, 100])
    expect(state.commands).toEqual(
      new Map([
        ['A', 'proceed'],
        ['F', 'proceed']
      ])
    )
  })
})

describe('pressTile on signals without a route', () => {
  it('refuses proceed and shunting when no route could lock, changing nothing', () => {
    // D proceeds only on <A -> B -> D -> F>, which needs turnout 2 straight.
    const thrown = advance(
      pressTile(initialSrkState(), TOPOLOGY, TURNOUT_2, 0),
      TOPOLOGY,
      TURNOUT_MOVE_MS
    )
    const refused = pressTile(thrown, TOPOLOGY, GREEN_D, TURNOUT_MOVE_MS)
    expect(refused).toEqual({ ...thrown, notice: 'No route for signal D' })
    expect(refused.lamps.size).toBe(0)
    // D shunts only on <D -> F>, which needs turnout 2 straight as well.
    expect(pressTile(thrown, TOPOLOGY, WHITE_D, TURNOUT_MOVE_MS)).toEqual({
      ...thrown,
      notice: 'No route for signal D'
    })
  })

  it('takes the position the points are moving to', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_2, 0)
    expect(pressTile(moving, TOPOLOGY, GREEN_D, 100).notice).toBe(
      'No route for signal D'
    )
    const back = advance(
      pressTile(
        advance(moving, TOPOLOGY, TURNOUT_MOVE_MS),
        TOPOLOGY,
        TURNOUT_2,
        TURNOUT_MOVE_MS
      ),
      TOPOLOGY,
      TURNOUT_MOVE_MS + 100
    )
    expect(
      pressTile(back, TOPOLOGY, GREEN_D, TURNOUT_MOVE_MS + 100).commands.get(
        'D'
      )
    ).toBe('proceed')
  })

  it('gives the command for a route whose other signals have none yet', () => {
    const state = pressTile(initialSrkState(), TOPOLOGY, GREEN_D, 0)
    expect(state.commands.get('D')).toBe('proceed')
    expect(state.lamps.has('D')).toBe(true)
  })

  it('gives the substitute command without looking for a route', () => {
    const state = press([GREEN_B, SZ_A], [0, 100])
    expect(state.commands.get('A')).toBe('substitute')
    expect(state.notice).toBeUndefined()
  })
})

describe('pressTile on a release button', () => {
  it('turns the lamp off once its signal is at stop', () => {
    const state = press([GREEN_A, GREEN_A, RELEASE_A], [0, 3000, 5000])
    expect(state.lamps.size).toBe(0)
    expect(state.notice).toBeUndefined()
  })

  it('is refused with a command, shown or not yet shown', () => {
    const given = press([GREEN_A], [0])
    expect(pressTile(given, TOPOLOGY, RELEASE_A, 10).notice).toBe(
      'Signal A is set; set it to stop first'
    )
    const shown = advance(given, TOPOLOGY, 2000)
    expect(pressTile(shown, TOPOLOGY, RELEASE_A, 2000).lamps.has('A')).toBe(
      true
    )
    const stopping = press([GREEN_A, GREEN_A], [0, 3000])
    expect(pressTile(stopping, TOPOLOGY, RELEASE_A, 3500).notice).toBe(
      'Signal A does not show stop yet'
    )
  })

  it('changes nothing when the lamp is off, but ends an old notice', () => {
    const state = initialSrkState()
    expect(pressTile(state, TOPOLOGY, RELEASE_A, 0)).toBe(state)
    const substitute = pressTile(state, TOPOLOGY, SZ_A, 0)
    expect(pressTile(substitute, TOPOLOGY, RELEASE_A, 10)).toBe(substitute)
    const refused = pressTile(
      pressTile(state, TOPOLOGY, GREEN_A, 0),
      TOPOLOGY,
      WHITE_A,
      5
    )
    const released = pressTile(
      { ...refused, lamps: new Set() },
      TOPOLOGY,
      RELEASE_A,
      10
    )
    expect(released.notice).toBeUndefined()
  })

  it('ends an old notice when a turnout in motion is pressed', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    const refused = { ...moving, notice: 'x' }
    expect(pressTile(refused, TOPOLOGY, TURNOUT_1, 10).notice).toBeUndefined()
  })

  it('releases shunting signals by their own release button', () => {
    const state = press([TM1, TM1, RELEASE_TM1], [0, 3000, 5000])
    expect(state.lamps.size).toBe(0)
  })
})
