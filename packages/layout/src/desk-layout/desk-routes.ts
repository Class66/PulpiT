import {
  isTurnout,
  routeStraightAxis,
  type TileLayers
} from '../tile/layers.ts'
import type { Cell } from './desk-layout.ts'
import { isValidLabel } from './label.ts'

export const MAX_ROUTE_NAME_LENGTH = 40

export const TURNOUT_ROUTES = ['horizontal', 'vertical', 'diagonal'] as const
export type TurnoutRoute = (typeof TURNOUT_ROUTES)[number]

// The aspect of a main signal in a route: proceed.
export const ROUTE_SIGNAL = 'green'
export type RouteSignal = typeof ROUTE_SIGNAL

// A tile locked in a route.
export type RouteTile = Cell & {
  // Turnouts only: the route that was set when the tile was locked.
  route?: TurnoutRoute
  // Main signals only.
  signal?: RouteSignal
}

export type DeskRoute = {
  name: string
  // In the order they were locked.
  tiles: readonly RouteTile[]
}

// A route as read from a file, before it is checked.
export type DeskRouteFile = {
  name: string
  tiles: readonly (Cell & { route?: string; signal?: string })[]
}

export type ParsedRoutes = {
  routes: DeskRoute[]
  errors: string[]
}

export function isValidRouteName(value: unknown): value is string {
  return isValidLabel(value, MAX_ROUTE_NAME_LENGTH)
}

function isTurnoutRoute(value: string): value is TurnoutRoute {
  return (TURNOUT_ROUTES as readonly string[]).includes(value)
}

// Only a route layer with states (an "-off" file) can show that it is locked.
export function isLockable(layers: TileLayers): boolean {
  return [layers.routeStraight, layers.routeDiagonal].some(file =>
    file?.endsWith('-off.png')
  )
}

// The routes a turnout can be locked in: its straight one and the diagonal one; none on other tiles.
export function turnoutRoutes(layers: TileLayers): TurnoutRoute[] {
  const axis = routeStraightAxis(layers)
  return isTurnout(layers) && axis ? [axis, 'diagonal'] : []
}

// Optional fields only when set, so a route tile never holds `undefined`.
function routeTile({ column, row, route, signal }: RouteTile): RouteTile {
  return {
    column,
    row,
    ...(route !== undefined && { route }),
    ...(signal !== undefined && { signal })
  }
}

// The file is assumed to have the right shape. Names are stored trimmed and compared that way.
// The tiles of a route are not compared with the desk here: checkRouteRules does that on Save desk.
export function parseRoutes(
  routes: readonly DeskRouteFile[],
  isInGrid: (cell: Cell) => boolean
): ParsedRoutes {
  const errors: string[] = []
  const names = new Set<string>()
  const parsed = routes.map(({ name, tiles }, routeIndex): DeskRoute => {
    const at = `routes[${routeIndex}]`
    const isNameValid = isValidRouteName(name)
    const trimmed = isNameValid ? name.trim() : ''
    if (!isNameValid) {
      errors.push(
        `${at}: name must be 1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`
      )
    } else if (names.has(trimmed)) {
      errors.push(`${at}: another route is already named "${trimmed}"`)
    } else {
      names.add(trimmed)
    }

    const taken = new Set<string>()
    const routeTiles = tiles.flatMap(
      ({ column, row, route, signal }, tileIndex) => {
        const tileAt = `${at}.tiles[${tileIndex}]`
        const key = `${column},${row}`
        if (!isInGrid({ column, row })) {
          errors.push(`${tileAt}: (${column}, ${row}) is outside the grid`)
          return []
        }
        if (taken.has(key)) {
          errors.push(`${tileAt}: (${column}, ${row}) is already in this route`)
          return []
        }
        taken.add(key)
        if (route !== undefined && !isTurnoutRoute(route)) {
          errors.push(
            `${tileAt}: route must be horizontal, vertical or diagonal`
          )
          return []
        }
        if (signal !== undefined && signal !== ROUTE_SIGNAL) {
          errors.push(`${tileAt}: signal must be ${ROUTE_SIGNAL}`)
          return []
        }
        // Copied field by field, so unknown fields are dropped.
        return [routeTile({ column, row, route, signal })]
      }
    )
    return { name: trimmed, tiles: routeTiles }
  })
  return { routes: parsed, errors }
}

// Each route keeps the order of its tiles; a tile that `move` maps to undefined is dropped.
export function moveRouteTiles(
  routes: readonly DeskRoute[],
  move: (cell: Cell) => Cell | undefined
): DeskRoute[] {
  return routes.map(route => ({
    ...route,
    tiles: route.tiles.flatMap(tile => {
      const cell = move(tile)
      return cell ? [{ ...tile, column: cell.column, row: cell.row }] : []
    })
  }))
}
