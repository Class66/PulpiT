import { cellLabel } from './column-label.ts'
import { tileAt, tileLayers, type DeskLayout } from './desk-layout.ts'
import {
  isLockable,
  ROUTE_SIGNAL,
  turnoutRoutes,
  type DeskRoute,
  type RouteTile
} from './desk-routes.ts'

// What is wrong with one locked tile of a route, against the tile now in its cell.
function routeTileErrors(layout: DeskLayout, entry: RouteTile): string[] {
  const tile = tileAt(layout, entry)
  const layers = tile && tileLayers(tile)
  if (!layers || !isLockable(layers)) {
    return ['there is no tile with a route that can be locked']
  }
  const errors: string[] = []
  const allowed = turnoutRoutes(layers)
  const isTurnoutTile = allowed.length > 0
  if (!isTurnoutTile && entry.route !== undefined) {
    errors.push('only a turnout has a route set')
  }
  if (
    isTurnoutTile &&
    (entry.route === undefined || !allowed.includes(entry.route))
  ) {
    errors.push(`a turnout needs its route set, ${allowed.join(' or ')}`)
  }
  const hasSignalMain = layers.signalMain !== undefined
  if (hasSignalMain && entry.signal === undefined) {
    errors.push(`a main signal needs signal ${ROUTE_SIGNAL}`)
  }
  if (!hasSignalMain && entry.signal !== undefined) {
    errors.push('only a tile with a main signal has a signal')
  }
  return errors
}

function routeErrors(layout: DeskLayout, route: DeskRoute): string[] {
  const name = `Route "${route.name}"`
  if (route.tiles.length === 0) {
    return [`${name}: it has no tiles`]
  }
  return route.tiles.flatMap(entry =>
    routeTileErrors(layout, entry).map(
      error => `${name}, ${cellLabel(entry)}: ${error}`
    )
  )
}

// Routes are recorded on the desk as it was: tiles moved, replaced or removed later leave entries
// that no longer fit. Checked on Save desk, with the other layout rules.
export function checkRouteRules(layout: DeskLayout): string[] {
  return (layout.routes ?? []).flatMap(route => routeErrors(layout, route))
}
