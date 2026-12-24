import { settleTurnout } from '../tile/turnout-position.ts'
import type { SrkState } from './srk-state.ts'

// What fell due by `now` (ms): the points that arrived.
export function advance(state: SrkState, now: number): SrkState {
  const arrived = [...state.turnoutsArriveAt].filter(([, at]) => at <= now)
  if (arrived.length === 0) {
    return state
  }
  let turnouts = state.turnouts
  const turnoutsArriveAt = new Map(state.turnoutsArriveAt)
  for (const [key] of arrived) {
    turnouts = settleTurnout(turnouts, key)
    turnoutsArriveAt.delete(key)
  }
  return { ...state, turnouts, turnoutsArriveAt }
}

// When advance has something to do next (ms); undefined while nothing is pending.
export function nextDueAt(state: SrkState): number | undefined {
  const times = [...state.turnoutsArriveAt.values()]
  return times.length > 0 ? Math.min(...times) : undefined
}
