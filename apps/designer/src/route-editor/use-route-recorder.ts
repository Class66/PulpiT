import { useCallback, useMemo, useReducer } from 'react'
import type {
  DeskLayout,
  DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type {
  RouteKind,
  RoutePoints,
  RouteTile
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { withRouteSignals } from '@pulpit/layout/desk-routes/route-recording.ts'
import { IDLE_RECORDER, recorderReducer } from './route-recorder.ts'

export type RouteRecorder = {
  // undefined while nothing is recorded.
  kind: RouteKind | undefined
  // The tiles clicked so far, with the signals that change.
  tiles: readonly RouteTile[]
  // Whether the route starts at a signal; a route without one cannot be saved.
  hasStartSignal: boolean
  notice: string | undefined
  start: (kind: RouteKind) => void
  click: (tile: DeskTile, points?: RoutePoints) => void
  stop: () => void
}

// The route being recorded on the desk (there may be no desk yet). The callbacks keep their identity,
// so the desk's cells are not redrawn.
export function useRouteRecorder(
  layout: DeskLayout | undefined
): RouteRecorder {
  const [state, dispatch] = useReducer(recorderReducer, IDLE_RECORDER)
  const { kind } = state

  const tiles = useMemo(
    () => (kind && layout ? withRouteSignals(layout, state.tiles, kind) : []),
    [layout, kind, state.tiles]
  )

  const start = useCallback(
    (nextKind: RouteKind) => dispatch({ type: 'start', kind: nextKind }),
    []
  )
  const click = useCallback(
    (tile: DeskTile, points?: RoutePoints) => {
      if (layout) {
        dispatch({ type: 'click', layout, tile, points })
      }
    },
    [layout]
  )
  const stop = useCallback(() => dispatch({ type: 'stop' }), [])

  return {
    kind,
    tiles,
    hasStartSignal: tiles[0]?.signal !== undefined,
    notice: state.notice,
    start,
    click,
    stop
  }
}
