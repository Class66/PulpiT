import { cellKey, type Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  positionOf,
  pressTurnout,
  TURNOUT_MOVE_MS
} from '@pulpit/layout/tile/turnout-position.ts'
import {
  hasRouteFor,
  lockedRouteAt,
  needsCommand,
  rescheduleLocks
} from './srk-routes.ts'
import { SIGNAL_DELAY_MS, type SrkState } from './srk-state.ts'
import type { SrkCommand, SrkTopology } from './srk-topology.ts'

// A press that changes nothing still ends the notice of the press before.
function ignore(state: SrkState): SrkState {
  return state.notice === undefined ? state : { ...state, notice: undefined }
}

// A refused press changes nothing but the notice.
function refuse(state: SrkState, notice: string): SrkState {
  return state.notice === notice ? state : { ...state, notice }
}

// The points move for TURNOUT_MOVE_MS; a press while they move is ignored.
function throwTurnout(
  state: SrkState,
  topology: SrkTopology,
  key: string,
  now: number
): SrkState {
  if (lockedRouteAt(state, topology, key)) {
    return refuse(
      state,
      `Turnout ${topology.turnouts.get(key)} is on a locked route`
    )
  }
  if (positionOf(state.turnouts, key).moving) {
    return ignore(state)
  }
  return {
    ...state,
    turnouts: pressTurnout(state.turnouts, key),
    turnoutsArriveAt: new Map(state.turnoutsArriveAt).set(
      key,
      now + TURNOUT_MOVE_MS
    ),
    notice: undefined
  }
}

// Gives the signal a command (undefined: stop). It shows it after SIGNAL_DELAY_MS, unless it shows it
// already: a command taken back within that time changes nothing on the signal.
function setCommand(
  state: SrkState,
  signal: string,
  command: SrkCommand | undefined,
  now: number
): SrkState {
  const commands = new Map(state.commands)
  const shownAt = new Map(state.shownAt)
  if (command) {
    commands.set(signal, command)
  } else {
    commands.delete(signal)
  }
  if (state.shown.get(signal) === command) {
    shownAt.delete(signal)
  } else {
    shownAt.set(signal, now + SIGNAL_DELAY_MS)
  }
  // Proceed and shunting light the lamp of the release button at once; only that button turns it off.
  const lamps =
    command === 'proceed' || command === 'shunting'
      ? new Set(state.lamps).add(signal)
      : state.lamps
  return { ...state, commands, shownAt, lamps, notice: undefined }
}

// A button of a signal is a toggle: the first press sets the command, the next one stop. A signal has
// one command at a time, and never goes from one aspect to another without showing stop.
function pressSignalButton(
  state: SrkState,
  topology: SrkTopology,
  signal: string,
  action: SrkCommand,
  now: number
): SrkState {
  const current = state.commands.get(signal)
  if (current === action) {
    return setCommand(state, signal, undefined, now)
  }
  if (current) {
    return refuse(
      state,
      `Signal ${signal} is already set; set it to stop first`
    )
  }
  // On a locked route only its own signals may get the aspect it needs again; substitute never.
  const route = lockedRouteAt(
    state,
    topology,
    topology.signals.get(signal)?.key ?? ''
  )
  if (route && !needsCommand(route, signal, action)) {
    return refuse(state, `Signal ${signal} is on a locked route`)
  }
  const shown = state.shown.get(signal)
  if (shown && shown !== action) {
    return refuse(state, `Signal ${signal} has not shown stop yet`)
  }
  // Proceed and shunting only when some route could still lock for them; substitute never locks one.
  if (
    action !== 'substitute' &&
    !hasRouteFor(state, topology, signal, action)
  ) {
    return refuse(state, `No route for signal ${signal}`)
  }
  return setCommand(state, signal, action, now)
}

function isAtStop(state: SrkState, signal: string): boolean {
  return !state.commands.has(signal) && !state.shown.has(signal)
}

function turnLampsOff(state: SrkState, signals: readonly string[]): SrkState {
  const lamps = new Set(state.lamps)
  signals.forEach(signal => lamps.delete(signal))
  return { ...state, lamps, notice: undefined }
}

// The release button of a signal releases the locked route that has the signal, once every signal of the
// route is at stop (no command, nothing shown), and turns the lamps of all its signals off. Without a
// locked route it only turns the lamp off, once the signal is at stop.
function pressRelease(
  state: SrkState,
  topology: SrkTopology,
  signal: string
): SrkState {
  const routeIndex = [...state.lockedRoutes].find(index =>
    topology.routes[index].signals.some(
      routeSignal => routeSignal.signal === signal
    )
  )
  if (routeIndex === undefined) {
    if (!state.lamps.has(signal)) {
      return ignore(state)
    }
    if (state.commands.has(signal)) {
      return refuse(state, `Signal ${signal} is set; set it to stop first`)
    }
    if (state.shown.has(signal)) {
      return refuse(state, `Signal ${signal} does not show stop`)
    }
    return turnLampsOff(state, [signal])
  }
  const routeSignals = topology.routes[routeIndex].signals.map(
    routeSignal => routeSignal.signal
  )
  const notAtStop = routeSignals.filter(name => !isAtStop(state, name))
  if (notAtStop.length === 1) {
    return refuse(state, `Signal ${notAtStop[0]} does not show stop yet`)
  }
  if (notAtStop.length > 1) {
    return refuse(state, `Signals ${notAtStop.join(', ')} do not show stop yet`)
  }
  const lockedRoutes = new Set(state.lockedRoutes)
  lockedRoutes.delete(routeIndex)
  return turnLampsOff({ ...state, lockedRoutes }, routeSignals)
}

// What a press of the button changes; routes that become met or unmet are worked out after it.
function press(
  state: SrkState,
  topology: SrkTopology,
  key: string,
  now: number
): SrkState {
  const button = topology.buttons.get(key)
  if (!button) {
    return state
  }
  if (button.action === 'turnout') {
    return throwTurnout(state, topology, key, now)
  }
  if (button.action === 'release') {
    return pressRelease(state, topology, button.signal)
  }
  return pressSignalButton(state, topology, button.signal, button.action, now)
}

// Why the turnouts cannot all be set at once now; undefined when they can. Not while a route is locked (the
// points could move under a train), nor while a signal is not at stop (its route could lock while the
// drives still move).
export function setTurnoutsRefusal(state: SrkState): string | undefined {
  if (state.lockedRoutes.size > 0) {
    return 'Turnouts cannot be set while a route is locked'
  }
  if (state.commands.size > 0 || state.shown.size > 0) {
    return 'Turnouts cannot be set while a signal is not at stop'
  }
  return undefined
}

// Throws every turnout that lies otherwise, those that still move included: diverging for those in
// `diverging` (cell keys), straight for the rest. With every signal at stop no route is about to lock, so
// none is rescheduled.
export function setTurnouts(
  state: SrkState,
  topology: SrkTopology,
  diverging: ReadonlySet<string>,
  now: number
): SrkState {
  const refusal = setTurnoutsRefusal(state)
  if (refusal !== undefined) {
    return refuse(state, refusal)
  }
  const thrown = [...topology.turnouts.keys()].filter(
    key => positionOf(state.turnouts, key).pressed !== diverging.has(key)
  )
  if (thrown.length === 0) {
    return ignore(state)
  }
  const turnouts = new Map(state.turnouts)
  const turnoutsArriveAt = new Map(state.turnoutsArriveAt)
  for (const key of thrown) {
    turnouts.set(key, { pressed: diverging.has(key), moving: true })
    turnoutsArriveAt.set(key, now + TURNOUT_MOVE_MS)
  }
  return { ...state, turnouts, turnoutsArriveAt, notice: undefined }
}

// A press of the button on the tile at `cell` at `now` (ms), on a state advanced to `now`.
export function pressTile(
  state: SrkState,
  topology: SrkTopology,
  cell: Cell,
  now: number
): SrkState {
  const next = press(state, topology, cellKey(cell), now)
  return next === state ? state : rescheduleLocks(next, topology, now)
}
