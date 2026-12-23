import { BUTTON_LAYERS } from '../tile/layers.ts'
import { cellLabel } from './column-label.ts'
import { tileLayers, type DeskLayout, type DeskTile } from './desk-layout.ts'
import {
  afterPrefix,
  beforeSuffix,
  hasButtonColour,
  hasSymbol,
  mainSignalButtons,
  neighbours,
  RELEASE_PREFIX,
  releaseSymbolFor,
  REPEATER_PREFIX,
  routeAxis,
  SUBSTITUTE_PREFIX,
  WHITE_SUFFIX,
  type Axis,
  type SymbolTile
} from './desk-symbols.ts'

function isGreenOnAxis(tile: DeskTile, axis: Axis): boolean {
  return routeAxis(tile) === axis && hasButtonColour(tile, 'green')
}

function describeSides(axis: Axis): string {
  return axis === 'horizontal' ? 'to its left or right' : 'above or below it'
}

function hasGreenNeighbour(
  layout: DeskLayout,
  tile: DeskTile,
  axis: Axis
): boolean {
  return neighbours(layout, tile, axis).some(next => isGreenOnAxis(next, axis))
}

// The shunting signal tiles, whatever their route.
function shuntingSignals(layout: DeskLayout): SymbolTile[] {
  return layout.tiles
    .filter(hasSymbol)
    .filter(tile => tileLayers(tile).signalShunting !== undefined)
}

// A symbol names one tile that a substitute or release button points to.
function duplicateSymbolErrors(targets: readonly SymbolTile[]): string[] {
  const cellsBySymbol = new Map<string, string[]>()
  for (const tile of targets) {
    cellsBySymbol.set(tile.symbol, [
      ...(cellsBySymbol.get(tile.symbol) ?? []),
      cellLabel(tile)
    ])
  }
  return [...cellsBySymbol]
    .filter(([, cells]) => cells.length > 1)
    .map(
      ([symbol, cells]) =>
        `${cells.join(', ')}: the symbol ${symbol} is used more than once; the symbols of signal green buttons and of shunting signals must be unique`
    )
}

// A substitute or white button, or a repeater signal, names the green button of a main signal;
// '' means its symbol has no signal part. Returns the error text without the cell, or undefined.
function signalButtonError(
  symbol: string,
  signalSymbol: string,
  signalButtonSymbols: ReadonlySet<string>,
  symbolHint: string
): string | undefined {
  if (signalSymbol === '') {
    return symbolHint
  }
  if (!signalButtonSymbols.has(signalSymbol)) {
    return `${symbol} has no green button with the symbol ${signalSymbol} next to a main signal`
  }
  return undefined
}

// Layout rules of a control desk. The desk may still be saved with errors, so they are texts to show.
export function checkDeskRules(layout: DeskLayout): string[] {
  const errors: string[] = []
  // A substitute signal button, a white button and a repeater signal belong to the green button of
  // a main signal; a release button to a shunting signal tile or, as well, to the green button of a
  // main signal.
  const signalButtons = mainSignalButtons(layout)
  const shuntingTiles = shuntingSignals(layout)
  const signalButtonSymbols = new Set(signalButtons.map(tile => tile.symbol))
  const releaseSymbols = new Set(
    [...shuntingTiles, ...signalButtons].flatMap(
      tile => releaseSymbolFor(tile.symbol) ?? []
    )
  )
  let substituteCount = 0
  let counterCount = 0

  for (const tile of layout.tiles) {
    const layers = tileLayers(tile)
    const at = cellLabel(tile)
    const axis = routeAxis(tile)
    const symbol = tile.symbol ?? ''
    const isWhiteButton = hasButtonColour(tile, 'white')

    if (axis && (layers.signalMain || isWhiteButton)) {
      if (!hasGreenNeighbour(layout, tile, axis)) {
        const tileKind = layers.signalMain ? 'a main signal' : 'a white button'
        errors.push(
          `${at}: ${tileKind} needs a tile with a green button on the same route ${describeSides(axis)}`
        )
      }
    }

    // These tiles report a missing symbol themselves, with the symbol they expect.
    const hasSymbolRule =
      layers.buttonSignalSubstitute !== undefined ||
      layers.buttonRelease !== undefined ||
      layers.signalRepeater !== undefined ||
      isWhiteButton
    const hasButtonLayer = BUTTON_LAYERS.some(
      layer => layers[layer] !== undefined
    )
    const needsSymbol = hasButtonLayer || layers.signalMain !== undefined
    if (needsSymbol && !hasSymbolRule && tile.symbol === undefined) {
      errors.push(
        `${at}: this tile needs a symbol; turnouts, buttons, main signals and signals with a button have one`
      )
    }

    if (layers.buttonSignalSubstitute) {
      substituteCount += 1
      const error = signalButtonError(
        symbol,
        afterPrefix(symbol, SUBSTITUTE_PREFIX),
        signalButtonSymbols,
        `a substitute signal button needs the symbol ${SUBSTITUTE_PREFIX} + the symbol of a signal's green button, e.g. ${SUBSTITUTE_PREFIX}A`
      )
      if (error) {
        errors.push(`${at}: ${error}`)
      }
    }

    if (layers.signalRepeater) {
      const error = signalButtonError(
        symbol,
        afterPrefix(symbol, REPEATER_PREFIX),
        signalButtonSymbols,
        `a repeater signal needs the symbol ${REPEATER_PREFIX} + the symbol of a signal's green button, e.g. ${REPEATER_PREFIX}A`
      )
      if (error) {
        errors.push(`${at}: ${error}`)
      }
    }

    if (isWhiteButton) {
      const error = signalButtonError(
        symbol,
        beforeSuffix(symbol, WHITE_SUFFIX),
        signalButtonSymbols,
        `a white button needs the symbol of a signal's green button + ${WHITE_SUFFIX}, e.g. A${WHITE_SUFFIX} for A`
      )
      if (error) {
        errors.push(`${at}: ${error}`)
      }
    }

    if (layers.buttonRelease && !releaseSymbols.has(symbol)) {
      errors.push(
        `${at}: a release button needs the symbol ${RELEASE_PREFIX} + the symbol of a shunting signal or of a signal's green button, with its first letter in lower case, e.g. ${RELEASE_PREFIX}tm1 for Tm1 or ${RELEASE_PREFIX}a for A`
      )
    }

    if (layers.counter) {
      counterCount += 1
    }
  }

  errors.push(...duplicateSymbolErrors([...signalButtons, ...shuntingTiles]))

  if (substituteCount > 0 && counterCount !== substituteCount) {
    errors.push(
      `There are ${substituteCount} substitute signal button(s) and ${counterCount} counter(s): each substitute signal button needs exactly one counter`
    )
  }
  return errors
}
