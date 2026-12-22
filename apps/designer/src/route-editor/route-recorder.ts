import {
  tileLayers,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type {
  RouteKind,
  RoutePoints,
  RouteTile
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  canStartRoute,
  routeTileInfo,
  toggleRouteTile
} from '@pulpit/layout/desk-routes/route-recording.ts'

// A route being recorded. `kind` is undefined while nothing is recorded.
export type RecorderState = {
  kind: RouteKind | undefined
  // In the order they were clicked; signals are derived from them (withRouteSignals).
  tiles: readonly RouteTile[]
  notice: string | undefined
}

export type RecorderAction =
  | { type: 'start'; kind: RouteKind }
  | {
      type: 'click'
      layout: DeskLayout
      tile: DeskTile
      // The route a turnout is set to; leave it out on other tiles.
      points?: RoutePoints
    }
  | { type: 'stop' }

export const IDLE_RECORDER: RecorderState = {
  kind: undefined,
  tiles: [],
  notice: undefined
}

export const START_NOTICES: Record<RouteKind, string> = {
  train: 'Start at a main signal',
  shunting: 'Start at a main or shunting signal'
}

// A click on a tile outside the rules changes nothing: not a tile with a route, not a neighbour
// of the last tile. Only a first click on a tile that cannot start the route says why.
export function recorderReducer(
  state: RecorderState,
  action: RecorderAction
): RecorderState {
  if (action.type === 'start') {
    return { kind: action.kind, tiles: [], notice: undefined }
  }
  if (action.type === 'stop') {
    return IDLE_RECORDER
  }
  const { kind } = state
  if (!kind) {
    return state
  }
  const layers = tileLayers(action.tile)
  if (!routeTileInfo(layers).isRecordable) {
    return state
  }
  if (state.tiles.length === 0 && !canStartRoute(kind, layers)) {
    return { ...state, notice: START_NOTICES[kind] }
  }
  const tiles = toggleRouteTile(state.tiles, action.tile, action.points)
  return tiles === state.tiles ? state : { ...state, tiles, notice: undefined }
}
