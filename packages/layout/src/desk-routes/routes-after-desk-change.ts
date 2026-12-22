import type { DeskLayout } from '../desk-layout/desk-layout.ts'
import {
  parseDeskRoutes,
  ROUTES_VERSION,
  type DeskRoute,
  type DeskRoutes,
  type RouteTile
} from './desk-routes.ts'
import { withRouteSignals } from './route-recording.ts'

// A whole column or row taken out of the desk.
export type DeskLine = { axis: 'column' | 'row'; index: number }

export type RoutesAfterDeskChange = {
  // The routes that still fit, with their coordinates following the tiles.
  routes: DeskRoutes
  // Names of the routes that no longer fit.
  broken: readonly string[]
  // True when a removed column or row held route tiles, so every route of the desk was dropped.
  isEveryRouteDropped: boolean
}

function isInLine({ column, row }: RouteTile, { axis, index }: DeskLine) {
  return (axis === 'column' ? column : row) === index
}

// The tiles after the removed line move one column left or one row up.
function shiftTile(tile: RouteTile, { axis, index }: DeskLine): RouteTile {
  if (axis === 'column') {
    return tile.column > index ? { ...tile, column: tile.column - 1 } : tile
  }
  return tile.row > index ? { ...tile, row: tile.row - 1 } : tile
}

function sameSignal(a: RouteTile['signal'], b: RouteTile['signal']): boolean {
  return a?.layer === b?.layer && a?.aspect === b?.aspect
}

// A route fits when the desk would accept it from a file and its signals are what recording it there would give.
function routeFits(route: DeskRoute, layout: DeskLayout): boolean {
  const parsed = parseDeskRoutes(
    { version: ROUTES_VERSION, routes: [route] },
    layout
  )
  if (!parsed.ok) {
    return false
  }
  const current = withRouteSignals(layout, route.tiles, route.kind)
  return route.tiles.every((tile, index) =>
    sameSignal(tile.signal, current[index]?.signal)
  )
}

// Which routes survive a change of the desk. `removed` is the column or row taken out of it: when any route has a
// tile there, all the routes of the desk are broken; otherwise they follow their tiles. Returns the same `routes`
// when nothing changed.
export function routesAfterDeskChange(
  routes: DeskRoutes,
  next: DeskLayout,
  removed?: DeskLine
): RoutesAfterDeskChange {
  if (routes.routes.length === 0) {
    return { routes, broken: [], isEveryRouteDropped: false }
  }
  if (
    removed &&
    routes.routes.some(route => route.tiles.some(t => isInLine(t, removed)))
  ) {
    return {
      routes: { ...routes, routes: [] },
      broken: routes.routes.map(route => route.name),
      isEveryRouteDropped: true
    }
  }
  const kept: DeskRoute[] = []
  const broken: string[] = []
  for (const route of routes.routes) {
    const adapted: DeskRoute = removed
      ? { ...route, tiles: route.tiles.map(tile => shiftTile(tile, removed)) }
      : route
    if (routeFits(adapted, next)) {
      kept.push(adapted)
    } else {
      broken.push(route.name)
    }
  }
  const isUnchanged = !removed && broken.length === 0
  return {
    routes: isUnchanged ? routes : { ...routes, routes: kept },
    broken,
    isEveryRouteDropped: false
  }
}
