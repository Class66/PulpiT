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

// From the tile border to the text, on a tile where it sits in a corner.
const CORNER_INSET = 12

// A diagonal route from a corner with a shunting signal leaves the opposite corner free
// (measured on route-diagonal-top-left*.png, route-diagonal-bottom-right*.png,
// signal-shunting-diagonal-bottom-left*.png and signal-shunting-diagonal-top-right*.png).
// Routes from the top-right and bottom-left corners have no free corner, so no symbol.
function inCorner(layers: TileLayers): SymbolPlacement | undefined {
  const route = layers.routeDiagonal
  if (!route || !layers.signalShunting) {
    return undefined
  }
  if (route.startsWith('route-diagonal-top-left')) {
    return {
      x: TILE_SIZE - CORNER_INSET,
      y: TILE_SIZE - CORNER_INSET - HALF_CAP,
      rotate: 0,
      anchor: 'end'
    }
  }
  if (route.startsWith('route-diagonal-bottom-right')) {
    return {
      x: CORNER_INSET,
      y: CORNER_INSET + HALF_CAP,
      rotate: 0,
      anchor: 'start'
    }
  }
  return undefined
}

// The release button (with its lamp on the right) takes the text below it, starting at the button's
// left edge so a long label stays on the tile; the substitute button has it on its right.
function byFixedButton(layers: TileLayers): SymbolPlacement | undefined {
  const release = layers.buttonRelease && hitArea(layers.buttonRelease)
  if (release) {
    return {
      x: release.cx - release.r,
      y: release.cy + release.r + GAP + HALF_CAP,
      rotate: 0,
      anchor: 'start'
    }
  }
  const substitute =
    layers.buttonSignalSubstitute && hitArea(layers.buttonSignalSubstitute)
  if (substitute) {
    return besideButton(substitute, true)
  }
  return undefined
}

// Tiles with a straight route have a place for a symbol, and so do diagonal shunting signal tiles
// and the release and substitute buttons.
export function symbolPlacement(
  layers: TileLayers
): SymbolPlacement | undefined {
  const route = layers.routeStraight
  if (!route) {
    return inCorner(layers) ?? byFixedButton(layers)
  }
  const horizontal = route.startsWith('route-horizontal')
  // The round button only: a shunting signal fills its half of the tile like any other signal.
  const button = layers.button && hitArea(layers.button)
  return button ? besideButton(button, horizontal) : byRoute(layers, horizontal)
}
