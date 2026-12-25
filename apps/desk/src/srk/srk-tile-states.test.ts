import { describe, expect, it } from 'vitest'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { TURNOUT_MOVE_MS } from '@pulpit/layout/tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import {
  initialSrkState,
  SIGNAL_DELAY_MS,
  SUBSTITUTE_FLASH_MS
} from './srk-state.ts'
import { createStableTileStates, srkTileStates } from './srk-tile-states.ts'
import { advance } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1 = { column: 4, row: 3 }

describe('srkTileStates', () => {
  it('shows turnouts straight, with their buttons to press', () => {
    const states = srkTileStates(initialSrkState(), TOPOLOGY)
    expect(states.get('4,3')).toEqual({
      routeStraightState: 'set',
      routeDiagonalState: 'off',
      pressed: false,
      clickable: true
    })
  })

  it('shows both routes off while the points move, then the diverging route set', () => {
    const moving = pressTile(initialSrkState(), TOPOLOGY, TURNOUT_1, 0)
    expect(srkTileStates(moving, TOPOLOGY).get('4,3')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'off',
      pressed: true,
      clickable: true
    })
    const arrived = advance(moving, TOPOLOGY, TURNOUT_MOVE_MS)
    expect(srkTileStates(arrived, TOPOLOGY).get('4,3')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'set',
      pressed: true,
      clickable: true
    })
  })
})

const GREEN_A = { column: 1, row: 3 }
const GREEN_B = { column: 6, row: 3 }
const WHITE_A = { column: 0, row: 3 }
const SZ_A = { column: 5, row: 1 }
const GREEN_F = { column: 17, row: 3 }
const TM1 = { column: 12, row: 6 }

// The cells of the elements, by cell key.
const SIGNAL_A = '2,3'
const REPEATER_F = '19,3'
const RELEASE_A = '1,1'

function after(cells: readonly Cell[], at: number) {
  const pressed = cells.reduce(
    (state, cell) => pressTile(state, TOPOLOGY, cell, 0),
    initialSrkState()
  )
  return srkTileStates(advance(pressed, TOPOLOGY, at), TOPOLOGY)
}

describe('srkTileStates on signals', () => {
  it('starts with main signals red, shunting signals blue, repeaters orange, lamps off', () => {
    const states = srkTileStates(initialSrkState(), TOPOLOGY)
    expect(states.get(SIGNAL_A)).toEqual({ signalMainColor: 'red' })
    expect(states.get('12,6')).toMatchObject({
      signalShuntingColor: 'blue',
      pressed: false,
      clickable: true
    })
    expect(states.get(REPEATER_F)).toEqual({ signalRepeaterColor: 'orange' })
    expect(states.get(RELEASE_A)).toEqual({ pressed: false, clickable: true })
    expect(states.get('1,3')).toEqual({ pressed: false, clickable: true })
  })

  it('presses the green button and lights the lamp at once, the signal follows after a second', () => {
    const early = after([GREEN_A], SIGNAL_DELAY_MS - 1)
    expect(early.get('1,3')).toEqual({ pressed: true, clickable: true })
    expect(early.get(RELEASE_A)).toEqual({ pressed: true, clickable: true })
    expect(early.get(SIGNAL_A)).toEqual({ signalMainColor: 'red' })
    expect(after([GREEN_A], SIGNAL_DELAY_MS).get(SIGNAL_A)).toMatchObject({
      signalMainColor: 'green'
    })
  })

  it('shows shunting as white on the main and the shunting signal', () => {
    expect(after([WHITE_A], SIGNAL_DELAY_MS).get(SIGNAL_A)).toMatchObject({
      signalMainColor: 'white'
    })
    expect(after([TM1], SIGNAL_DELAY_MS).get('12,6')).toMatchObject({
      signalShuntingColor: 'white',
      pressed: true
    })
  })

  it('shows the substitute aspect flashing with the lamp of SzA lit and the release lamp off', () => {
    const states = after([SZ_A], SIGNAL_DELAY_MS)
    expect(states.get(SIGNAL_A)).toEqual({ signalMainColor: 'white-red' })
    expect(states.get('5,1')).toEqual({ pressed: true, clickable: true })
    expect(states.get(RELEASE_A)).toEqual({ pressed: false, clickable: true })
    expect(
      after([SZ_A], SIGNAL_DELAY_MS + SUBSTITUTE_FLASH_MS).get(SIGNAL_A)
    ).toEqual({ signalMainColor: 'red' })
  })

  it('leaves the signal, its button and the release lamp as they were when no route is possible', () => {
    // B has a command, so every route of A has an opposing signal.
    const states = after([GREEN_B, GREEN_A], SIGNAL_DELAY_MS)
    expect(states.get(SIGNAL_A)).toEqual({ signalMainColor: 'red' })
    expect(states.get('1,3')).toEqual({ pressed: false, clickable: true })
    expect(states.get(RELEASE_A)).toEqual({ pressed: false, clickable: true })
  })

  it('shows a repeater green only while its main signal shows green', () => {
    expect(after([GREEN_F], SIGNAL_DELAY_MS - 1).get(REPEATER_F)).toEqual({
      signalRepeaterColor: 'orange'
    })
    expect(after([GREEN_F], SIGNAL_DELAY_MS).get(REPEATER_F)).toEqual({
      signalRepeaterColor: 'green'
    })
  })
})

describe('createStableTileStates', () => {
  it('keeps the object of a tile that did not change', () => {
    const keepUnchanged = createStableTileStates()
    const initial = keepUnchanged(srkTileStates(initialSrkState(), TOPOLOGY))
    const pressed = pressTile(initialSrkState(), TOPOLOGY, GREEN_A, 0)
    const changed = keepUnchanged(srkTileStates(pressed, TOPOLOGY))
    expect(changed.get('1,3')).not.toBe(initial.get('1,3'))
    expect(changed.get(RELEASE_A)).not.toBe(initial.get(RELEASE_A))
    expect(changed.get(SIGNAL_A)).toBe(initial.get(SIGNAL_A))
    expect(changed.get('4,3')).toBe(initial.get('4,3'))
    expect(changed.get(REPEATER_F)).toBe(initial.get(REPEATER_F))
  })
})
