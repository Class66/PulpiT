import {
  turnoutRouteStates,
  type SignalMainColor,
  type TileOptions
} from '@pulpit/layout/tile/layers.ts'
import { positionOf } from '@pulpit/layout/tile/turnout-position.ts'
import type { SrkState } from './srk-state.ts'
import type { SrkTopology } from './srk-topology.ts'

// What the module sets on a tile; the rest stays as in the preset. A pick of TileOptions, so the
// desk grid takes it as it is.
export type SrkTileState = Pick<
  TileOptions,
  | 'routeStraightState'
  | 'routeDiagonalState'
  | 'signalMainColor'
  | 'signalRepeaterColor'
  | 'signalShuntingColor'
  | 'pressed'
  | 'clickable'
>

function mainSignalColor(state: SrkState, signal: string): SignalMainColor {
  switch (state.shown.get(signal)) {
    case 'proceed':
      return 'green'
    case 'shunting':
      return 'white'
    case 'substitute':
      return state.isFlashWhite ? 'white-red' : 'red'
    case undefined:
      return 'red'
  }
}

// By cell key: the tiles the module operates, as they look in this state.
export function srkTileStates(
  state: SrkState,
  topology: SrkTopology
): ReadonlyMap<string, SrkTileState> {
  const states = new Map<string, SrkTileState>()
  // A tile may take several parts: a shunting signal is a signal and a button.
  const add = (key: string, part: SrkTileState): void => {
    states.set(key, { ...states.get(key), ...part })
  }
  for (const key of topology.turnouts.keys()) {
    const { pressed, moving } = positionOf(state.turnouts, key)
    add(key, { ...turnoutRouteStates(pressed, moving), pressed })
  }
  for (const { name, kind, key } of topology.signals.values()) {
    if (kind === 'main') {
      add(key, { signalMainColor: mainSignalColor(state, name) })
    } else {
      const isShunting = state.shown.get(name) === 'shunting'
      add(key, { signalShuntingColor: isShunting ? 'white' : 'blue' })
    }
  }
  for (const [key, signal] of topology.repeaters) {
    const isGreen = state.shown.get(signal) === 'proceed'
    add(key, { signalRepeaterColor: isGreen ? 'green' : 'orange' })
  }
  for (const [key, button] of topology.buttons) {
    if (button.action === 'turnout') {
      // The points give a turnout its `pressed`.
      add(key, { clickable: true })
      continue
    }
    const pressed =
      button.action === 'release'
        ? state.lamps.has(button.signal)
        : state.commands.get(button.signal) === button.action
    add(key, { pressed, clickable: true })
  }
  for (const index of state.lockedRoutes) {
    for (const [key, locked] of topology.routes[index].lockedStates) {
      add(key, locked)
    }
  }
  return states
}

function isSameState(a: SrkTileState, b: SrkTileState): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every(
    key => a[key as keyof SrkTileState] === b[key as keyof SrkTileState]
  )
}

// Hands out each new set of tile states with the previous object of every tile that did not change, so
// the memoized cells of the grid are not drawn again for it. Keeps the last set it handed out.
export function createStableTileStates(): (
  next: ReadonlyMap<string, SrkTileState>
) => ReadonlyMap<string, SrkTileState> {
  let previous: ReadonlyMap<string, SrkTileState> = new Map()
  return next => {
    const stable = new Map<string, SrkTileState>()
    for (const [key, tileState] of next) {
      const before = previous.get(key)
      stable.set(
        key,
        before && isSameState(before, tileState) ? before : tileState
      )
    }
    previous = stable
    return stable
  }
}
