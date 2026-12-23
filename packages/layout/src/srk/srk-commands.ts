import { cellKey, type Cell } from '../desk-layout/desk-layout.ts'
import {
  positionOf,
  pressTurnout,
  TURNOUT_MOVE_MS
} from '../tile/turnout-position.ts'
import type { SrkState } from './srk-state.ts'
import type { SrkTopology } from './srk-topology.ts'

// The points move for TURNOUT_MOVE_MS; a press while they move is ignored.
function throwTurnout(state: SrkState, key: string, now: number): SrkState {
  if (positionOf(state.turnouts, key).moving) {
    return state
  }
  return {
    ...state,
    turnouts: pressTurnout(state.turnouts, key),
    turnoutsArriveAt: new Map(state.turnoutsArriveAt).set(
      key,
      now + TURNOUT_MOVE_MS
    )
  }
}

// A press of the button on the tile at `cell` at `now` (ms), on a state advanced to `now`.
// Only turnouts are operated yet; the other buttons do nothing.
export function pressTile(
  state: SrkState,
  topology: SrkTopology,
  cell: Cell,
  now: number
): SrkState {
  const key = cellKey(cell)
  if (topology.buttons.get(key)?.action !== 'turnout') {
    return state
  }
  return throwTurnout(state, key, now)
}
