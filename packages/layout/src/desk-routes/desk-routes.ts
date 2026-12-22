import {
  sameCell,
  tileAt,
  tileLayers,
  type Cell,
  type DeskLayout
} from '../desk-layout/desk-layout.ts'
import {
  isTurnout,
  type SignalMainColor,
  type SignalShuntingColor,
  type TileLayers
} from '../tile/layers.ts'

export const ROUTES_VERSION = 1
export const MAX_ROUTE_NAME_LENGTH = 40

export type RouteKind = 'train' | 'shunting'

// The route a turnout was set to when its tile was clicked.
export type RoutePoints = 'horizontal' | 'vertical' | 'diagonal'

export type RouteAxis = Exclude<RoutePoints, 'diagonal'>

// A signal that changes in the route: the layer and the colour it shows.
export type RouteSignal =
  | { layer: 'signalMain'; aspect: Extract<SignalMainColor, 'green' | 'white'> }
  | { layer: 'signalShunting'; aspect: Extract<SignalShuntingColor, 'white'> }

export type RouteTile = Cell & {
  // Turnouts only.
  points?: RoutePoints
  // Only tiles whose signal changes.
  signal?: RouteSignal
}

export type DeskRoute = {
  // Unique ignoring case; see isValidRouteName.
  name: string
  kind: RouteKind
  // In the order they were clicked, which sets the direction.
  tiles: readonly RouteTile[]
}

export type DeskRoutes = {
  version: typeof ROUTES_VERSION
  routes: readonly DeskRoute[]
}

type RouteTileFile = Cell & {
  points?: string
  signal?: { layer: string; aspect: string }
}

// Routes as read from a file or localStorage, before the desk rules are checked.
export type DeskRoutesFile = {
  version: number
  routes: readonly {
    name: string
    kind: string
    tiles: readonly RouteTileFile[]
  }[]
}

export type RoutesParseResult =
  | { ok: true; routes: DeskRoutes }
  | { ok: false; errors: string[] }

const ROUTE_KINDS: readonly string[] = ['train', 'shunting']
const ROUTE_POINTS: readonly string[] = ['horizontal', 'vertical', 'diagonal']

// Colours a signal layer may show in a route of each kind.
const SIGNAL_ASPECTS = {
  train: { signalMain: ['green'] },
  shunting: { signalMain: ['white'], signalShunting: ['white'] }
} as const satisfies Record<
  RouteKind,
  {
    signalMain?: readonly SignalMainColor[]
    signalShunting?: readonly SignalShuntingColor[]
  }
>

function isRouteKind(value: string): value is RouteKind {
  return ROUTE_KINDS.includes(value)
}

function isRoutePoints(value: string): value is RoutePoints {
  return ROUTE_POINTS.includes(value)
}

// 1 to MAX_ROUTE_NAME_LENGTH characters (as counted by an input's maxLength), not blank, no control characters.
export function isValidRouteName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_ROUTE_NAME_LENGTH &&
    value.trim() !== '' &&
    !/\p{Cc}/u.test(value)
  )
}

// A name is taken when another route has it, ignoring case; `except` is the route being renamed.
export function isRouteNameTaken(
  routes: DeskRoutes,
  name: string,
  except?: string
): boolean {
  const wanted = name.toLowerCase()
  return routes.routes.some(
    route => route.name !== except && route.name.toLowerCase() === wanted
  )
}

// Optional fields only when set, so a tile never holds `undefined`.
export function routeTile({
  column,
  row,
  points,
  signal
}: RouteTile): RouteTile {
  return {
    column,
    row,
    ...(points !== undefined && { points }),
    ...(signal !== undefined && { signal })
  }
}

// A tile with a route layer can be part of a route.
export function hasRoute(layers: TileLayers): boolean {
  return Boolean(layers.routeStraight ?? layers.routeDiagonal)
}

// The axis of the straight route, undefined without one.
export function straightAxis(layers: TileLayers): RouteAxis | undefined {
  if (!layers.routeStraight) {
    return undefined
  }
  return layers.routeStraight.startsWith('route-vertical')
    ? 'vertical'
    : 'horizontal'
}

// The points a turnout can be set to: its straight route or the diagonal one.
function turnoutPoints(layers: TileLayers): readonly RoutePoints[] {
  return [straightAxis(layers) ?? 'horizontal', 'diagonal']
}

// The error of the signal, or undefined when it may stand on the tile in a route of this kind.
function signalError(
  layers: TileLayers,
  kind: RouteKind,
  signal: { layer: string; aspect: string }
): string | undefined {
  const allowed: Partial<Record<string, readonly string[]>> =
    SIGNAL_ASPECTS[kind]
  const aspects = Object.hasOwn(allowed, signal.layer)
    ? allowed[signal.layer]
    : undefined
  if (!aspects) {
    return `signal: layer "${signal.layer}" is not allowed in a ${kind} route`
  }
  if (!Object.hasOwn(layers, signal.layer)) {
    return `signal: the tile has no ${signal.layer} layer`
  }
  if (!aspects.includes(signal.aspect)) {
    return `signal: "${signal.aspect}" is not allowed on ${signal.layer} in a ${kind} route`
  }
  return undefined
}

// The error of the tile, or undefined; `kind` is undefined when the route's own kind is unknown.
function tileError(
  layout: DeskLayout,
  kind: RouteKind | undefined,
  { column, row, points, signal }: RouteTileFile
): string | undefined {
  const tile = tileAt(layout, { column, row })
  if (!tile) {
    return `no tile at (${column}, ${row})`
  }
  const layers = tileLayers(tile)
  if (!hasRoute(layers)) {
    return `the tile at (${column}, ${row}) has no route`
  }
  if (points !== undefined) {
    if (!isTurnout(layers)) {
      return `points: the tile at (${column}, ${row}) is not a turnout`
    }
    if (!isRoutePoints(points) || !turnoutPoints(layers).includes(points)) {
      return `points: "${points}" does not match the turnout at (${column}, ${row})`
    }
  }
  if (signal !== undefined && kind !== undefined) {
    return signalError(layers, kind, signal)
  }
  return undefined
}

// The file is assumed to have the right shape; only the rules of routes on the desk are checked.
export function parseDeskRoutes(
  file: DeskRoutesFile,
  layout: DeskLayout
): RoutesParseResult {
  const errors: string[] = []
  if (file.version !== ROUTES_VERSION) {
    errors.push(`version: expected ${ROUTES_VERSION}, got ${file.version}`)
  }

  const routes: DeskRoute[] = []
  const names = new Set<string>()
  for (const [index, entry] of file.routes.entries()) {
    const at = `routes[${index}]`
    const { name, kind } = entry
    const isNameValid = isValidRouteName(name)
    if (!isNameValid) {
      errors.push(
        `${at}: name must be 1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`
      )
    } else if (names.has(name.toLowerCase())) {
      errors.push(`${at}: the name "${name}" is already used`)
    } else {
      names.add(name.toLowerCase())
    }
    const validKind = isRouteKind(kind) ? kind : undefined
    if (!validKind) {
      errors.push(`${at}: unknown kind "${kind}"`)
    }

    const tiles: RouteTile[] = []
    for (const [tileIndex, tile] of entry.tiles.entries()) {
      const atTile = `${at}.tiles[${tileIndex}]`
      const error = tileError(layout, validKind, tile)
      if (error) {
        errors.push(`${atTile}: ${error}`)
      } else if (tiles.some(other => sameCell(other, tile))) {
        errors.push(
          `${atTile}: (${tile.column}, ${tile.row}) is already in the route`
        )
      } else {
        // Copied field by field, so unknown fields are dropped; points and signal were checked above.
        const { column, row, points, signal } = tile
        tiles.push(
          routeTile({
            column,
            row,
            points: points as RoutePoints | undefined,
            signal:
              signal &&
              ({
                layer: signal.layer,
                aspect: signal.aspect
              } as RouteSignal)
          })
        )
      }
    }
    if (validKind && isNameValid) {
      routes.push({ name, kind: validKind, tiles })
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }
  return { ok: true, routes: { version: ROUTES_VERSION, routes } }
}

export function emptyRoutes(): DeskRoutes {
  return { version: ROUTES_VERSION, routes: [] }
}

function assertNameFree(
  routes: DeskRoutes,
  name: string,
  except?: string
): void {
  if (!isValidRouteName(name)) {
    throw new RangeError(`Invalid route name: "${name}"`)
  }
  if (isRouteNameTaken(routes, name, except)) {
    throw new RangeError(`A route named "${name}" already exists`)
  }
}

// The route goes last; its name must be valid and not taken.
export function addRoute(routes: DeskRoutes, route: DeskRoute): DeskRoutes {
  assertNameFree(routes, route.name)
  return { ...routes, routes: [...routes.routes, route] }
}

// Renaming a route to its own name changes nothing; a new name that only differs in case is allowed.
export function renameRoute(
  routes: DeskRoutes,
  name: string,
  newName: string
): DeskRoutes {
  if (!routes.routes.some(route => route.name === name)) {
    throw new RangeError(`No route named "${name}"`)
  }
  if (name === newName) {
    return routes
  }
  assertNameFree(routes, newName, name)
  return {
    ...routes,
    routes: routes.routes.map(route =>
      route.name === name ? { ...route, name: newName } : route
    )
  }
}

// Removing a route that is not there changes nothing.
export function removeRoute(routes: DeskRoutes, name: string): DeskRoutes {
  if (!routes.routes.some(route => route.name === name)) {
    return routes
  }
  return {
    ...routes,
    routes: routes.routes.filter(route => route.name !== name)
  }
}
