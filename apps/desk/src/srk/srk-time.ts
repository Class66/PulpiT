import { settleTurnout } from '@pulpit/layout/tile/turnout-position.ts'
import { lockDueRoutes, rescheduleLocks } from './srk-routes.ts'
import { SUBSTITUTE_FLASH_MS, type SrkState } from './srk-state.ts'
import type { SrkTopology } from './srk-topology.ts'

function isSubstituteShown(state: SrkState): boolean {
  return [...state.shown.values()].includes('substitute')
}

// The substitute aspect flashes from the moment a signal shows it until none does.
function settleFlash(state: SrkState, at: number): SrkState {
  if (!isSubstituteShown(state)) {
    return state.flashAt === undefined && !state.isFlashWhite
      ? state
      : { ...state, flashAt: undefined, isFlashWhite: false }
  }
  return state.flashAt === undefined
    ? { ...state, isFlashWhite: true, flashAt: at + SUBSTITUTE_FLASH_MS }
    : state
}

// Everything that falls due at `at` (ms), the earliest due time.
function applyDue(
  state: SrkState,
  topology: SrkTopology,
  at: number
): SrkState {
  let next = state
  if ([...state.turnoutsArriveAt.values()].some(arriveAt => arriveAt <= at)) {
    let turnouts = state.turnouts
    const turnoutsArriveAt = new Map(state.turnoutsArriveAt)
    for (const [key, arriveAt] of state.turnoutsArriveAt) {
      if (arriveAt <= at) {
        turnouts = settleTurnout(turnouts, key)
        turnoutsArriveAt.delete(key)
      }
    }
    next = { ...next, turnouts, turnoutsArriveAt }
  }
  if ([...state.shownAt.values()].some(shownAt => shownAt <= at)) {
    const shown = new Map(state.shown)
    const shownAt = new Map(state.shownAt)
    for (const [signal, due] of state.shownAt) {
      if (due <= at) {
        const command = state.commands.get(signal)
        if (command) {
          shown.set(signal, command)
        } else {
          shown.delete(signal)
        }
        shownAt.delete(signal)
      }
    }
    next = { ...next, shown, shownAt }
  }
  next = lockDueRoutes(next, topology, at)
  if (next.flashAt !== undefined && next.flashAt <= at) {
    next = {
      ...next,
      isFlashWhite: !next.isFlashWhite,
      flashAt: next.flashAt + SUBSTITUTE_FLASH_MS
    }
  }
  return rescheduleLocks(settleFlash(next, at), topology, at)
}

// When advance has something to do next (ms); undefined while nothing is pending.
export function nextDueAt(state: SrkState): number | undefined {
  const times = [
    ...state.turnoutsArriveAt.values(),
    ...state.shownAt.values(),
    ...state.lockAt.values(),
    ...(state.flashAt === undefined ? [] : [state.flashAt])
  ]
  return times.length > 0 ? Math.min(...times) : undefined
}

// What fell due by `now` (ms), applied in time order: the points that arrived, the signals that changed,
// the routes that locked, the flashing.
export function advance(
  state: SrkState,
  topology: SrkTopology,
  now: number
): SrkState {
  let current = state
  for (
    let due = nextDueAt(current);
    due !== undefined && due <= now;
    due = nextDueAt(current)
  ) {
    current = applyDue(current, topology, due)
  }
  return current
}
