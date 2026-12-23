import { describe, expect, it } from 'vitest'
import { TURNOUT_MOVE_MS } from '../tile/turnout-position.ts'
import { pressTile } from './srk-commands.ts'
import { initialSrkState } from './srk-state.ts'
import { srkTileStates } from './srk-tile-states.ts'
import { advance } from './srk-time.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1 = { column: 4, row: 3 }

describe('srkTileStates', () => {
  it('shows only the turnouts, straight, with their buttons to press', () => {
    const states = srkTileStates(initialSrkState(), TOPOLOGY)
    expect([...states.keys()]).toEqual([...TOPOLOGY.turnouts.keys()])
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
    const arrived = advance(moving, TURNOUT_MOVE_MS)
    expect(srkTileStates(arrived, TOPOLOGY).get('4,3')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'set',
      pressed: true,
      clickable: true
    })
  })
})
