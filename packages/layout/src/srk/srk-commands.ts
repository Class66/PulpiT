import { cellKey, type Cell } from '../desk-layout/desk-layout.ts'
import {
  positionOf,
  pressTurnout,
  TURNOUT_MOVE_MS
} from '../tile/turnout-position.ts'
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
function throwTurnout(state: SrkState, key: string, now: number): SrkState {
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
  const shown = state.shown.get(signal)
  if (shown && shown !== action) {
    return refuse(state, `Signal ${signal} has not shown stop yet`)
  }
  return setCommand(state, signal, action, now)
}

// The release button turns its lamp off once its signal is at stop.
function pressRelease(state: SrkState, signal: string): SrkState {
  if (!state.lamps.has(signal)) {
    return ignore(state)
  }
  if (state.commands.has(signal)) {
    return refuse(state, `Signal ${signal} is set; set it to stop first`)
  }
  if (state.shown.has(signal)) {
    return refuse(state, `Signal ${signal} does not show stop`)
  }
  const lamps = new Set(state.lamps)
  lamps.delete(signal)
  return { ...state, lamps, notice: undefined }
}

// A press of the button on the tile at `cell` at `now` (ms), on a state advanced to `now`.
export function pressTile(
  state: SrkState,
  topology: SrkTopology,
  cell: Cell,
  now: number
): SrkState {
  const key = cellKey(cell)
  const button = topology.buttons.get(key)
  if (!button) {
    return state
  }
  if (button.action === 'turnout') {
    return throwTurnout(state, key, now)
  }
  if (button.action === 'release') {
    return pressRelease(state, button.signal)
  }
  return pressSignalButton(state, button.signal, button.action, now)
}
