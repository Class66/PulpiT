import {
  tileAt,
  tileLayers,
  type DeskLayout,
  type DeskTile
} from './desk-layout.ts'

// How the symbols of desk tiles name each other; shared by the desk rules and the desk app's SRK module.

export type Axis = 'horizontal' | 'vertical'

export const SUBSTITUTE_PREFIX = 'Sz'
export const REPEATER_PREFIX = 'Sp'
export const RELEASE_PREFIX = 'Z'
export const WHITE_SUFFIX = 'm'

export type SymbolTile = DeskTile & { symbol: string }

export function hasSymbol(tile: DeskTile): tile is SymbolTile {
  return tile.symbol !== undefined
}

// The direction of the straight route; the "off" variants count too.
export function routeAxis(tile: DeskTile): Axis | undefined {
  const route = tileLayers(tile).routeStraight
  if (route?.startsWith('route-horizontal')) {
    return 'horizontal'
  }
  if (route?.startsWith('route-vertical')) {
    return 'vertical'
  }
  return undefined
}

// The colour is in the file name; the black buttons of turnouts have none of these.
export function hasButtonColour(
  tile: DeskTile,
  colour: 'green' | 'white'
): boolean {
  return tileLayers(tile).button?.includes(`-${colour}-`) ?? false
}

// The tiles along the route: left and right, or above and below.
export function neighbours(
  layout: DeskLayout,
  tile: DeskTile,
  axis: Axis
): DeskTile[] {
  const steps =
    axis === 'horizontal'
      ? [
          { column: -1, row: 0 },
          { column: 1, row: 0 }
        ]
      : [
          { column: 0, row: -1 },
          { column: 0, row: 1 }
        ]
  return steps.flatMap(step => {
    const next = tileAt(layout, {
      column: tile.column + step.column,
      row: tile.row + step.row
    })
    return next ? [next] : []
  })
}

// The main signals beside the tile on its straight route.
export function mainSignalsBeside(
  layout: DeskLayout,
  tile: DeskTile
): DeskTile[] {
  const axis = routeAxis(tile)
  if (!axis) {
    return []
  }
  return neighbours(layout, tile, axis).filter(
    next => tileLayers(next).signalMain !== undefined
  )
}

// The green button tiles that have a main signal beside them on their route; the symbol of such a
// button names the signal.
export function mainSignalButtons(layout: DeskLayout): SymbolTile[] {
  return layout.tiles
    .filter(hasSymbol)
    .filter(
      tile =>
        hasButtonColour(tile, 'green') &&
        mainSignalsBeside(layout, tile).length > 0
    )
}

// Z + the symbol with its first letter in lower case (A -> Za, Tm1 -> Ztm1). A symbol that does
// not start with a capital has no release symbol: the case matters.
export function releaseSymbolFor(symbol: string): string | undefined {
  const firstLetter = symbol.slice(0, 1)
  if (firstLetter === firstLetter.toLowerCase()) {
    return undefined
  }
  return `${RELEASE_PREFIX}${firstLetter.toLowerCase()}${symbol.slice(1)}`
}

// The part of the symbol after the prefix; '' without the prefix.
export function afterPrefix(symbol: string, prefix: string): string {
  return symbol.startsWith(prefix) ? symbol.slice(prefix.length) : ''
}

// The part of the symbol before the suffix; '' without the suffix.
export function beforeSuffix(symbol: string, suffix: string): string {
  return symbol.endsWith(suffix) ? symbol.slice(0, -suffix.length) : ''
}
