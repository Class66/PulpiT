import {
  cellKey,
  sameCell,
  tileAt,
  tileLayers,
  type Cell,
  type DeskLayout
} from '../desk-layout/desk-layout.ts'
import { isTurnout, type TileLayers, type TileOptions } from '../tile/layers.ts'
import {
  hasRoute,
  routeTile,
  straightAxis,
  type DeskRoute,
  type RouteAxis,
  type RouteKind,
  type RoutePoints,
  type RouteSignal,
  type RouteTile
} from './desk-routes.ts'

type SignalLayer = RouteSignal['layer']

export type RouteTileInfo = {
  // The tile has a route layer, so it can be part of a route.
  isRecordable: boolean
  isTurnout: boolean
  // The axis of the straight route; undefined without one.
  axis: RouteAxis | undefined
  // Signal layers the tile has.
  signals: readonly SignalLayer[]
}

// The direction of travel through a tile.
export type RouteDirection =
  | 'leftToRight'
  | 'rightToLeft'
  | 'topToBottom'
  | 'bottomToTop'

// What a route changes on a tile, as props of Tile.
export type RouteTileState = Pick<
  TileOptions,
  | 'routeStraightState'
  | 'routeDiagonalState'
  | 'signalMainColor'
  | 'signalShuntingColor'
  | 'pressed'
>

// Corners in the file name of a signal: `signal-main-horizontal-bottom-left-red.png`.
const SIGNAL_FILE =
  /^signal-(?:main|shunting)-(horizontal|vertical|diagonal)-((?:top|bottom|left|right)-(?:top|bottom|left|right))-/
// The corner of a diagonal route without a straight branch: `route-diagonal-top-left-off.png`.
const ROUTE_DIAGONAL_CORNER = /^route-diagonal-((?:top|bottom)-(?:left|right))/

// The corner of a signal (main, or shunting on a straight route) that faces the direction.
const STRAIGHT_FACING: Record<RouteDirection, string> = {
  leftToRight: 'bottom-left',
  rightToLeft: 'top-right',
  topToBottom: 'left-top',
  bottomToTop: 'right-bottom'
}

// The corner of a diagonal shunting signal that faces the direction, by the corner of the tile's route.
const DIAGONAL_FACING: Record<
  RouteDirection,
  Partial<Record<string, string>>
> = {
  leftToRight: { 'top-left': 'bottom-left', 'bottom-left': 'top-left' },
  rightToLeft: { 'bottom-right': 'top-right', 'top-right': 'bottom-right' },
  topToBottom: { 'top-left': 'top-right', 'top-right': 'top-left' },
  bottomToTop: { 'bottom-left': 'bottom-right', 'bottom-right': 'bottom-left' }
}

export function routeTileInfo(layers: TileLayers): RouteTileInfo {
  const signals: SignalLayer[] = []
  if (layers.signalMain) {
    signals.push('signalMain')
  }
  if (layers.signalShunting) {
    signals.push('signalShunting')
  }
  return {
    isRecordable: hasRoute(layers),
    isTurnout: isTurnout(layers),
    axis: straightAxis(layers),
    signals
  }
}

// A route starts at a main signal; a shunting route at a main or a shunting signal.
export function canStartRoute(kind: RouteKind, layers: TileLayers): boolean {
  const { isRecordable, signals } = routeTileInfo(layers)
  return (
    isRecordable &&
    (signals.includes('signalMain') ||
      (kind === 'shunting' && signals.includes('signalShunting')))
  )
}

// Cells to the left, right, above or below; never a diagonal one.
export function isNeighbour(a: Cell, b: Cell): boolean {
  return Math.abs(a.column - b.column) + Math.abs(a.row - b.row) === 1
}

// Only the last tile can be unlocked, so a route never has a gap. Otherwise the tile is appended when it is
// the first or a neighbour of the last one. Anything else returns `tiles` itself.
// `points` is the route a turnout was set to; leave it out elsewhere.
export function toggleRouteTile(
  tiles: readonly RouteTile[],
  { column, row }: Cell,
  points?: RoutePoints
): readonly RouteTile[] {
  const cell = { column, row }
  const last = tiles.at(-1)
  if (last && sameCell(last, cell)) {
    return tiles.slice(0, -1)
  }
  if (tiles.some(tile => sameCell(tile, cell))) {
    return tiles
  }
  if (last && !isNeighbour(last, cell)) {
    return tiles
  }
  return [...tiles, { ...cell, ...(points !== undefined && { points }) }]
}

function stepDirection(from: Cell, to: Cell): RouteDirection {
  if (to.column !== from.column) {
    return to.column > from.column ? 'leftToRight' : 'rightToLeft'
  }
  return to.row > from.row ? 'topToBottom' : 'bottomToTop'
}

// A tile takes the direction of the step that entered it; the first one that of the step to the second.
// A route of one tile has no direction yet.
export function tileDirections(
  tiles: readonly Cell[]
): (RouteDirection | undefined)[] {
  return tiles.map((tile, index) => {
    const previous = tiles[index - 1]
    if (previous) {
      return stepDirection(previous, tile)
    }
    const next = tiles[index + 1]
    return next ? stepDirection(tile, next) : undefined
  })
}

// Whether the signal on the tile stands on the side of the track that matches the direction.
export function facesDirection(
  direction: RouteDirection,
  layers: TileLayers,
  layer: SignalLayer
): boolean {
  const file = layers[layer]
  const match = file ? SIGNAL_FILE.exec(file) : null
  if (!match) {
    return false
  }
  const [, orientation, corner] = match
  if (orientation !== 'diagonal') {
    return STRAIGHT_FACING[direction] === corner
  }
  const routeCorner = ROUTE_DIAGONAL_CORNER.exec(
    layers.routeDiagonal ?? ''
  )?.[1]
  return (
    routeCorner !== undefined &&
    DIAGONAL_FACING[direction][routeCorner] === corner
  )
}

// The colour a signal layer shows in a route of this kind.
function routeSignal(kind: RouteKind, layer: SignalLayer): RouteSignal {
  if (layer === 'signalShunting') {
    return { layer, aspect: 'white' }
  }
  return { layer, aspect: kind === 'train' ? 'green' : 'white' }
}

// The signal the route starts at: a main signal, in a shunting route also a shunting one.
function startSignal(
  kind: RouteKind,
  layers: TileLayers
): RouteSignal | undefined {
  if (layers.signalMain) {
    return routeSignal(kind, 'signalMain')
  }
  return kind === 'shunting' && layers.signalShunting
    ? routeSignal(kind, 'signalShunting')
    : undefined
}

// A signal on the side of the direction; a train route changes main signals only.
function facingSignal(
  kind: RouteKind,
  direction: RouteDirection | undefined,
  layers: TileLayers
): RouteSignal | undefined {
  if (!direction) {
    return undefined
  }
  if (layers.signalMain && facesDirection(direction, layers, 'signalMain')) {
    return routeSignal(kind, 'signalMain')
  }
  if (
    kind === 'shunting' &&
    layers.signalShunting &&
    facesDirection(direction, layers, 'signalShunting')
  ) {
    return routeSignal(kind, 'signalShunting')
  }
  return undefined
}

// The signal that changes on each tile (same order as `tiles`): the start signal and those facing the
// direction of their tile.
export function routeSignals(
  layout: DeskLayout,
  tiles: readonly Cell[],
  kind: RouteKind
): (RouteSignal | undefined)[] {
  const directions = tileDirections(tiles)
  return tiles.map((cell, index) => {
    const tile = tileAt(layout, cell)
    if (!tile) {
      return undefined
    }
    const layers = tileLayers(tile)
    const start = index === 0 ? startSignal(kind, layers) : undefined
    return start ?? facingSignal(kind, directions[index], layers)
  })
}

// The tiles with the signals that change; `signal` of the given tiles is recomputed.
export function withRouteSignals(
  layout: DeskLayout,
  tiles: readonly RouteTile[],
  kind: RouteKind
): RouteTile[] {
  const signals = routeSignals(layout, tiles, kind)
  return tiles.map(({ column, row, points }, index) =>
    routeTile({ column, row, points, signal: signals[index] })
  )
}

// Route layers drawn `locked`; a turnout shows the branch it was set to. Layers without states stay as drawn.
export function lockedRoute(
  layers: TileLayers,
  points: RoutePoints | undefined
): RouteTileState {
  if (isTurnout(layers)) {
    return points === 'diagonal'
      ? {
          routeStraightState: 'off',
          routeDiagonalState: 'locked',
          pressed: true
        }
      : {
          routeStraightState: 'locked',
          routeDiagonalState: 'off',
          pressed: false
        }
  }
  return {
    ...(layers.routeStraight?.endsWith('-off.png') && {
      routeStraightState: 'locked'
    }),
    ...(layers.routeDiagonal?.endsWith('-off.png') && {
      routeDiagonalState: 'locked'
    })
  }
}

function signalColour(signal: RouteSignal | undefined): RouteTileState {
  if (!signal) {
    return {}
  }
  return signal.layer === 'signalMain'
    ? { signalMainColor: signal.aspect }
    : { signalShuntingColor: signal.aspect }
}

// What each tile of the route looks like, by cellKey: route `locked` and signal colours.
// Shared by recording and the preview of a recorded route.
export function routeTileStates(
  layout: DeskLayout,
  route: Pick<DeskRoute, 'tiles'>
): Map<string, RouteTileState> {
  const states = new Map<string, RouteTileState>()
  for (const { column, row, points, signal } of route.tiles) {
    const tile = tileAt(layout, { column, row })
    if (!tile) {
      continue
    }
    states.set(cellKey({ column, row }), {
      ...lockedRoute(tileLayers(tile), points),
      ...signalColour(signal)
    })
  }
  return states
}
