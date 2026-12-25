import { positionOf } from '@pulpit/layout/tile/turnout-position.ts'
import { ROUTE_LOCK_DELAY_MS, type SrkState } from './srk-state.ts'
import type { SrkCommand, SrkRoute, SrkTopology } from './srk-topology.ts'

// Whether `longer` continues `shorter` in one chain: it has more tiles, the tiles of `shorter` come in it
// as one run in the same order, with its turnouts at the same positions. Two routes over the same tiles
// do not continue each other, so they never replace each other in turn.
function extendsRoute(longer: SrkRoute, shorter: SrkRoute): boolean {
  const first = longer.keys.indexOf(shorter.keys[0])
  return (
    longer.keys.length > shorter.keys.length &&
    first >= 0 &&
    shorter.keys.every((key, offset) => longer.keys[first + offset] === key) &&
    shorter.turnouts.every(({ key, isDiverging }) =>
      longer.turnouts.some(
        turnout => turnout.key === key && turnout.isDiverging === isDiverging
      )
    )
  )
}

// The locked routes that the route at `index` continues; it replaces them when it locks.
function extendedLockedRoutes(
  state: SrkState,
  topology: SrkTopology,
  index: number
): number[] {
  return [...state.lockedRoutes].filter(locked =>
    extendsRoute(topology.routes[index], topology.routes[locked])
  )
}

// The cell keys of the tiles of every locked route that the route at `index` does not continue.
function lockedKeys(
  state: SrkState,
  topology: SrkTopology,
  index: number
): Set<string> {
  const extended = new Set(extendedLockedRoutes(state, topology, index))
  return new Set(
    [...state.lockedRoutes]
      .filter(locked => !extended.has(locked))
      .flatMap(locked => topology.routes[locked].keys)
  )
}

// The locked route that has the tile at `key`.
export function lockedRouteAt(
  state: SrkState,
  topology: SrkTopology,
  key: string
): SrkRoute | undefined {
  return [...state.lockedRoutes]
    .map(index => topology.routes[index])
    .find(route => route.keys.includes(key))
}

// A signal on the route's tiles that is not one of its signals (an opposing one) has a command.
function hasOpposingCommand(
  state: SrkState,
  topology: SrkTopology,
  route: SrkRoute
): boolean {
  const ownSignals = new Set(route.signals.map(({ signal }) => signal))
  return [...topology.signals.values()].some(
    ({ key, name }) =>
      route.keys.includes(key) &&
      !ownSignals.has(name) &&
      state.commands.has(name)
  )
}

// The route lists the signal with that command.
export function needsCommand(
  route: SrkRoute,
  signal: string,
  command: SrkCommand
): boolean {
  return route.signals.some(
    routeSignal =>
      routeSignal.signal === signal && routeSignal.command === command
  )
}

// Whether a route could still lock for the signal given the command: the route needs that command on the
// signal, its turnouts are set (or moving) as it needs them, none of its tiles is on a locked route (except
// one it continues) and no other signal on its tiles has a command. Its other signals may get their commands
// later. A locked route counts for its own signals, which may give its aspect again after stop.
export function hasRouteFor(
  state: SrkState,
  topology: SrkTopology,
  signal: string,
  command: SrkCommand
): boolean {
  return topology.routes.some((route, index) => {
    if (!needsCommand(route, signal, command)) {
      return false
    }
    if (state.lockedRoutes.has(index)) {
      return true
    }
    const taken = lockedKeys(state, topology, index)
    return (
      route.turnouts.every(
        ({ key, isDiverging }) =>
          positionOf(state.turnouts, key).pressed === isDiverging
      ) &&
      route.keys.every(key => !taken.has(key)) &&
      !hasOpposingCommand(state, topology, route)
    )
  })
}

// Every signal of the route has its command, no other signal on its tiles has one, and every turnout
// lies at rest as the route needs it.
function isMet(
  state: SrkState,
  topology: SrkTopology,
  route: SrkRoute
): boolean {
  return (
    !hasOpposingCommand(state, topology, route) &&
    route.signals.every(
      ({ signal, command }) => state.commands.get(signal) === command
    ) &&
    route.turnouts.every(({ key, isDiverging }) => {
      const { pressed, moving } = positionOf(state.turnouts, key)
      return !moving && pressed === isDiverging
    })
  )
}

// Of two routes that share a tile, the one with more signals wins, then the longer one, then the one
// earlier in the file.
function byPriority(topology: SrkTopology) {
  return (a: number, b: number): number => {
    const first = topology.routes[a]
    const second = topology.routes[b]
    return (
      second.signals.length - first.signals.length ||
      second.keys.length - first.keys.length ||
      a - b
    )
  }
}

function hasSameTimes(
  a: ReadonlyMap<number, number>,
  b: ReadonlyMap<number, number>
): boolean {
  return a.size === b.size && [...a].every(([index, at]) => b.get(index) === at)
}

// Works out which routes are about to lock at `at` (ms): the routes that are met and touch no locked route
// but the ones they continue, the strongest of those that share a tile. A route keeps the time it started
// at as long as it stays among them, otherwise it starts over.
export function rescheduleLocks(
  state: SrkState,
  topology: SrkTopology,
  at: number
): SrkState {
  const claimed = new Set<string>()
  const lockAt = new Map<number, number>()
  const candidates = [...topology.routes.keys()]
    .filter(index => !state.lockedRoutes.has(index))
    .filter(index => isMet(state, topology, topology.routes[index]))
    .sort(byPriority(topology))
  for (const index of candidates) {
    const { keys } = topology.routes[index]
    const blocked = lockedKeys(state, topology, index)
    if (keys.every(key => !claimed.has(key) && !blocked.has(key))) {
      keys.forEach(key => claimed.add(key))
      lockAt.set(index, state.lockAt.get(index) ?? at + ROUTE_LOCK_DELAY_MS)
    }
  }
  return hasSameTimes(lockAt, state.lockAt) ? state : { ...state, lockAt }
}

// Locks the routes whose time has come; a route replaces the locked routes it continues.
export function lockDueRoutes(
  state: SrkState,
  topology: SrkTopology,
  at: number
): SrkState {
  const due = [...state.lockAt].filter(([, lockAt]) => lockAt <= at)
  if (due.length === 0) {
    return state
  }
  const lockedRoutes = new Set(state.lockedRoutes)
  const lockAt = new Map(state.lockAt)
  for (const [index] of due) {
    extendedLockedRoutes(state, topology, index).forEach(replaced =>
      lockedRoutes.delete(replaced)
    )
    lockedRoutes.add(index)
    lockAt.delete(index)
  }
  return { ...state, lockedRoutes, lockAt }
}
