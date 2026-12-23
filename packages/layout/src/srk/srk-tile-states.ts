import { turnoutRouteStates, type TileOptions } from '../tile/layers.ts'
import { positionOf } from '../tile/turnout-position.ts'
import type { SrkState } from './srk-state.ts'
import type { SrkTopology } from './srk-topology.ts'

// What the module sets on a tile; the rest stays as in the preset. A pick of TileOptions, so the
// desk grid takes it as it is.
export type SrkTileState = Pick<
  TileOptions,
  'routeStraightState' | 'routeDiagonalState' | 'pressed' | 'clickable'
>

// By cell key: the tiles the module operates, as they look in this state.
export function srkTileStates(
  state: SrkState,
  topology: SrkTopology
): ReadonlyMap<string, SrkTileState> {
  const states = new Map<string, SrkTileState>()
  for (const key of topology.turnouts.keys()) {
    const { pressed, moving } = positionOf(state.turnouts, key)
    states.set(key, {
      ...turnoutRouteStates(pressed, moving),
      pressed,
      clickable: true
    })
  }
  return states
}
