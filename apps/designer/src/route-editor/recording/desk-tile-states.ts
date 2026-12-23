import {
  cellKey,
  tileLayers,
  type DeskLayout
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { GridTileState } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type { RouteTile } from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  routeTileInfo,
  routeTileStates
} from '@pulpit/layout/desk-routes/route-recording.ts'
import { turnoutRouteStates } from '@pulpit/layout/tile/layers.ts'
import {
  positionOf,
  type TurnoutPositions
} from '@pulpit/layout/tile/turnout-position.ts'

// What the desk shows while a route is recorded: the tiles of the route `locked` with their signals,
// the other turnouts as they were thrown. Only the black button of a turnout outside the route can be pressed.
export function recordingTileStates(
  layout: DeskLayout,
  routeTiles: readonly RouteTile[],
  positions: TurnoutPositions
): Map<string, GridTileState> {
  const locked = routeTileStates(layout, { tiles: routeTiles })
  const states = new Map<string, GridTileState>(locked)
  for (const tile of layout.tiles) {
    const key = cellKey(tile)
    if (locked.has(key) || !routeTileInfo(tileLayers(tile)).isTurnout) {
      continue
    }
    const { pressed, moving } = positionOf(positions, key)
    states.set(key, {
      ...turnoutRouteStates(pressed, moving),
      pressed,
      clickable: true
    })
  }
  return states
}
