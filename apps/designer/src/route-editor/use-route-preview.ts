import { useMemo, useState } from 'react'
import type { GridTileState } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { DeskRoutes } from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routeTileStates } from '@pulpit/layout/desk-routes/route-recording.ts'

export type RoutePreview = {
  // The name of the route on show; undefined when none is.
  name: string | undefined
  // What the desk shows: the tiles of the route `locked` with their signals.
  tileStates: ReadonlyMap<string, GridTileState> | undefined
  show: (name: string) => void
  hide: () => void
}

// Shows a recorded route on the desk. A route that is gone (deleted, or the desk was replaced) is not shown.
export function useRoutePreview(
  layout: DeskLayout | undefined,
  routes: DeskRoutes
): RoutePreview {
  const [shownName, setShownName] = useState<string>()
  const route = routes.routes.find(({ name }) => name === shownName)

  const tileStates = useMemo(
    () => (layout && route ? routeTileStates(layout, route) : undefined),
    [layout, route]
  )

  return {
    name: tileStates ? route?.name : undefined,
    tileStates,
    show: setShownName,
    hide: () => setShownName(undefined)
  }
}
