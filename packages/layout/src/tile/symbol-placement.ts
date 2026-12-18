import { TILE_SIZE, hitArea, type HitArea } from './hit-areas.ts'
import { LAYER_ORDER, type LayerName, type TileLayers } from './layers.ts'

// Where the symbol is drawn, in the TILE_SIZE grid. (x, y) is the middle of the capitals,
// on the line the text runs along; -90 turns the text to read upwards.
export type SymbolPlacement = {
  x: number
  y: number
  rotate: 0 | -90
  anchor: 'start' | 'middle' | 'end'
}

// The straight route is a band across the tile, measured on route-horizontal*.png and route-vertical*.png:
// it starts at 52 and the first free pixel after it is 73.
const ROUTE_START = 52
const ROUTE_END = 73
const GAP = 4
// Half the capital height of the symbol font at --font-size-tile-symbol (16 units), rounded up.
const HALF_CAP = 6
const MIDDLE = TILE_SIZE / 2
const BEFORE_ROUTE = ROUTE_START - GAP - HALF_CAP
const AFTER_ROUTE = ROUTE_END + GAP + HALF_CAP

type Side = 'top' | 'bottom' | 'left' | 'right'

const SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right']

// The symbol sits by the route, and the plus mark is too small to be in the way.
const IGNORED_LAYERS: readonly LayerName[] = [
  'background',
  'routeStraight',
  'plus'
]

// Sides of the route taken by other graphics; the position is in their file names.
function takenSides(layers: TileLayers): Set<Side> {
  if (layers.counter) {
    return new Set(SIDES)
  }
  const taken = new Set<Side>()
  for (const layer of LAYER_ORDER) {
    const file = layers[layer]
    if (!file || IGNORED_LAYERS.includes(layer)) {
      continue
    }
    // Always at the top left; their names have no position.
    if (layer === 'buttonRelease' || layer === 'buttonSignalSubstitute') {
      taken.add('top')
      continue
    }
    for (const side of SIDES) {
      if (file.includes(`-${side}-`) || file.includes(`-${side}.`)) {
        taken.add(side)
      }
    }
  }
  return taken
}

// Next to the button, on the side with more room.
function besideButton(area: HitArea, horizontal: boolean): SymbolPlacement {
  const near = area.r + GAP
  if (horizontal) {
    const roomLeft = area.cx - area.r
    const roomRight = TILE_SIZE - area.cx - area.r
    return roomRight >= roomLeft
      ? { x: area.cx + near, y: area.cy, rotate: 0, anchor: 'start' }
      : { x: area.cx - near, y: area.cy, rotate: 0, anchor: 'end' }
  }
  const roomAbove = area.cy - area.r
  const roomBelow = TILE_SIZE - area.cy - area.r
  // Read upwards, so the end of the text is the one nearer the top.
  return roomBelow >= roomAbove
    ? { x: area.cx, y: area.cy + near, rotate: -90, anchor: 'end' }
    : { x: area.cx, y: area.cy - near, rotate: -90, anchor: 'start' }
}

// Beside the route, on a side no other graphic takes.
function byRoute(layers: TileLayers, horizontal: boolean): SymbolPlacement {
  const taken = takenSides(layers)
  if (horizontal) {
    const below = taken.has('top') && !taken.has('bottom')
    return {
      x: MIDDLE,
      y: below ? AFTER_ROUTE : BEFORE_ROUTE,
      rotate: 0,
      anchor: 'middle'
    }
  }
  const right = taken.has('left') && !taken.has('right')
  return {
    x: right ? AFTER_ROUTE : BEFORE_ROUTE,
    y: MIDDLE,
    rotate: -90,
    anchor: 'middle'
  }
}

// Only tiles with a straight route have a place for a symbol.
export function symbolPlacement(
  layers: TileLayers
): SymbolPlacement | undefined {
  const route = layers.routeStraight
  if (!route) {
    return undefined
  }
  const horizontal = route.startsWith('route-horizontal')
  // The round button only: a shunting signal fills its half of the tile like any other signal.
  const button = layers.button && hitArea(layers.button)
  return button ? besideButton(button, horizontal) : byRoute(layers, horizontal)
}
