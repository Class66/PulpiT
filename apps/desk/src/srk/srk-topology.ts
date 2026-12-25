import { cellLabel } from '@pulpit/layout/desk-layout/column-label.ts'
import {
  cellKey,
  tileAt,
  tileLayers,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  afterPrefix,
  beforeSuffix,
  hasButtonColour,
  mainSignalsBeside,
  releaseSymbolFor,
  REPEATER_PREFIX,
  SUBSTITUTE_PREFIX,
  WHITE_SUFFIX
} from '@pulpit/layout/desk-layout/desk-symbols.ts'
import type {
  DeskRoute,
  DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  lockedRoute,
  type RouteTileState
} from '@pulpit/layout/desk-routes/route-recording.ts'
import { isTurnout } from '@pulpit/layout/tile/layers.ts'

export type SrkSignalKind = 'main' | 'shunting'

export type SrkSignal = {
  // Unique: the symbol of the green button beside a main signal, the own symbol of a shunting signal.
  name: string
  kind: SrkSignalKind
  // The cell key of the signal's tile.
  key: string
}

// What the buttons of a signal set it to; a signal without a command is at stop.
export type SrkCommand = 'proceed' | 'shunting' | 'substitute'

// What the button on a tile does.
export type SrkButton =
  | { action: SrkCommand | 'release'; signal: string }
  | { action: 'turnout' }

export type SrkRouteSignal = {
  signal: string
  command: Exclude<SrkCommand, 'substitute'>
}

export type SrkRouteTurnout = {
  key: string
  // The points must lie diverging (button pressed), otherwise straight.
  isDiverging: boolean
}

export type SrkRoute = {
  name: string
  // The signal of its first tile; it must have a release button. The release button of any signal of the
  // route releases it.
  start: string
  // Every signal of the route with the command the route needs, in the order of the tiles.
  signals: readonly SrkRouteSignal[]
  turnouts: readonly SrkRouteTurnout[]
  // The cell keys of all its tiles.
  keys: readonly string[]
  // How its tiles look while it is locked (the route layers only), by cell key.
  lockedStates: ReadonlyMap<string, RouteTileState>
}

// What the SRK module operates on a desk, worked out once from the layout and its routes.
export type SrkTopology = {
  // By name.
  signals: ReadonlyMap<string, SrkSignal>
  // By the cell key of the tile with the button.
  buttons: ReadonlyMap<string, SrkButton>
  // By the cell key of a repeater signal: the name of the main signal it repeats.
  repeaters: ReadonlyMap<string, string>
  // By cell key: the name of the turnout in notices, its number or else its cell.
  turnouts: ReadonlyMap<string, string>
  // Only the routes that can be operated.
  routes: readonly SrkRoute[]
  // What cannot be operated, and why; the rest of the desk works.
  problems: readonly string[]
}

// A signal tile and the tile whose symbol names it: the green button beside a main signal, a shunting
// signal itself.
type Candidate = {
  name: string
  kind: SrkSignalKind
  tile: DeskTile
  namedBy: DeskTile
}

function groupBy<T>(
  items: readonly T[],
  keyOf: (item: T) => string
): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return groups
}

function isGreenButton(tile: DeskTile): boolean {
  return hasButtonColour(tile, 'green')
}

// "the white button Am", or "the white button" for a tile without a symbol.
function described(element: string, tile: DeskTile): string {
  return tile.symbol === undefined ? element : `${element} ${tile.symbol}`
}

// A green button names the one main signal beside it on its route.
function mainSignalCandidates(
  layout: DeskLayout,
  problems: string[]
): Candidate[] {
  const candidates: Candidate[] = []
  for (const button of layout.tiles.filter(isGreenButton)) {
    const at = cellLabel(button)
    const [signal, ...others] = mainSignalsBeside(layout, button)
    if (button.symbol === undefined) {
      problems.push(`${at}: the green button has no symbol to name its signal`)
    } else if (!signal) {
      problems.push(
        `${at}: the green button ${button.symbol} has no main signal beside it on its route`
      )
    } else if (others.length > 0) {
      problems.push(
        `${at}: the green button ${button.symbol} has a main signal on both sides`
      )
    } else {
      candidates.push({
        name: button.symbol,
        kind: 'main',
        tile: signal,
        namedBy: button
      })
    }
  }
  return candidates
}

function shuntingSignalCandidates(
  layout: DeskLayout,
  problems: string[]
): Candidate[] {
  const candidates: Candidate[] = []
  for (const tile of layout.tiles) {
    if (tileLayers(tile).signalShunting === undefined) {
      continue
    }
    if (tile.symbol === undefined) {
      problems.push(`${cellLabel(tile)}: the shunting signal has no symbol`)
    } else {
      candidates.push({
        name: tile.symbol,
        kind: 'shunting',
        tile,
        namedBy: tile
      })
    }
  }
  return candidates
}

// Main signals with no green button beside them; the others are named, or their green button
// reported its own problem.
function unnamedMainSignalProblems(layout: DeskLayout): string[] {
  const besideGreenButtons = new Set(
    layout.tiles
      .filter(isGreenButton)
      .flatMap(button => mainSignalsBeside(layout, button))
      .map(cellKey)
  )
  return layout.tiles
    .filter(
      tile =>
        tileLayers(tile).signalMain !== undefined &&
        !besideGreenButtons.has(cellKey(tile))
    )
    .map(
      tile =>
        `${cellLabel(tile)}: the main signal has no green button beside it on its route`
    )
}

// A name given to two signals, or a main signal named twice, leaves every signal involved unnamed.
function uniqueSignals(
  candidates: readonly Candidate[],
  problems: string[]
): Map<string, SrkSignal> {
  const byName = groupBy(candidates, candidate => candidate.name)
  const byTile = groupBy(candidates, candidate => cellKey(candidate.tile))
  for (const [name, named] of byName) {
    if (named.length > 1) {
      const cells = named.map(candidate => cellLabel(candidate.namedBy))
      problems.push(
        `${cells.join(', ')}: the symbol ${name} names more than one signal`
      )
    }
  }
  for (const [, named] of byTile) {
    if (named.length > 1) {
      const names = named.map(candidate => candidate.name)
      problems.push(
        `${cellLabel(named[0].tile)}: the main signal is named by more than one green button (${names.join(', ')})`
      )
    }
  }
  const signals = new Map<string, SrkSignal>()
  for (const { name, kind, tile } of candidates) {
    const key = cellKey(tile)
    if (byName.get(name)?.length === 1 && byTile.get(key)?.length === 1) {
      signals.set(name, { name, kind, key })
    }
  }
  return signals
}

// The main signal named by the signal part of a symbol; '' names none.
function namedMainSignal(
  signals: ReadonlyMap<string, SrkSignal>,
  tile: DeskTile,
  element: string,
  signalPart: string,
  problems: string[]
): string | undefined {
  const signal = signals.get(signalPart)
  if (signal?.kind === 'main') {
    return signal.name
  }
  problems.push(
    `${cellLabel(tile)}: ${described(element, tile)} names no main signal`
  )
  return undefined
}

type TileElements = Pick<SrkTopology, 'buttons' | 'repeaters' | 'turnouts'>

// The buttons that act on a named signal or a turnout, and the repeater signals.
function tileElements(
  layout: DeskLayout,
  candidates: readonly Candidate[],
  signals: ReadonlyMap<string, SrkSignal>,
  problems: string[]
): TileElements {
  const buttons = new Map<string, SrkButton>()
  const repeaters = new Map<string, string>()
  const turnouts = new Map<string, string>()
  for (const { name, kind, namedBy } of candidates) {
    if (signals.has(name)) {
      const action = kind === 'main' ? 'proceed' : 'shunting'
      buttons.set(cellKey(namedBy), { action, signal: name })
    }
  }
  const releaseTargets = new Map(
    [...signals.keys()].flatMap(name => {
      const symbol = releaseSymbolFor(name)
      return symbol === undefined ? [] : [[symbol, name] as const]
    })
  )

  for (const tile of layout.tiles) {
    const layers = tileLayers(tile)
    const key = cellKey(tile)
    const symbol = tile.symbol ?? ''
    if (hasButtonColour(tile, 'white')) {
      const signal = namedMainSignal(
        signals,
        tile,
        'the white button',
        beforeSuffix(symbol, WHITE_SUFFIX),
        problems
      )
      if (signal) {
        buttons.set(key, { action: 'shunting', signal })
      }
    }
    if (layers.buttonSignalSubstitute !== undefined) {
      const signal = namedMainSignal(
        signals,
        tile,
        'the substitute signal button',
        afterPrefix(symbol, SUBSTITUTE_PREFIX),
        problems
      )
      if (signal) {
        buttons.set(key, { action: 'substitute', signal })
      }
    }
    if (layers.signalRepeater !== undefined) {
      const signal = namedMainSignal(
        signals,
        tile,
        'the repeater signal',
        afterPrefix(symbol, REPEATER_PREFIX),
        problems
      )
      if (signal) {
        repeaters.set(key, signal)
      }
    }
    if (layers.buttonRelease !== undefined) {
      const signal = releaseTargets.get(symbol)
      if (signal) {
        buttons.set(key, { action: 'release', signal })
      } else {
        problems.push(
          `${cellLabel(tile)}: ${described('the release button', tile)} names no signal`
        )
      }
    }
    if (isTurnout(layers)) {
      turnouts.set(key, tile.symbol ?? cellLabel(tile))
      buttons.set(key, { action: 'turnout' })
    }
  }
  return { buttons, repeaters, turnouts }
}

// The route layers of the route's tiles drawn `locked`; a turnout shows the branch it was set to.
function lockedStates(
  layout: DeskLayout,
  route: DeskRoute
): Map<string, RouteTileState> {
  const states = new Map<string, RouteTileState>()
  for (const { column, row, points } of route.tiles) {
    const tile = tileAt(layout, { column, row })
    if (tile) {
      states.set(cellKey(tile), lockedRoute(tileLayers(tile), points))
    }
  }
  return states
}

// The route as the module operates it, or why it cannot be operated.
function srkRoute(
  layout: DeskLayout,
  route: DeskRoute,
  signalsByKey: ReadonlyMap<string, SrkSignal>,
  releasable: ReadonlySet<string>,
  turnouts: ReadonlyMap<string, string>
): SrkRoute | string {
  if (!route.tiles.at(0)?.signal) {
    return 'its first tile has no signal'
  }
  const signals: SrkRouteSignal[] = []
  for (const tile of route.tiles) {
    if (!tile.signal) {
      continue
    }
    const signal = signalsByKey.get(cellKey(tile))
    if (!signal) {
      return `the signal at ${cellLabel(tile)} cannot be operated`
    }
    const command = tile.signal.aspect === 'green' ? 'proceed' : 'shunting'
    signals.push({ signal: signal.name, command })
  }
  // The first tile has a signal, so it comes first.
  const start = signals[0].signal
  if (!releasable.has(start)) {
    return `its start signal ${start} has no release button`
  }
  return {
    name: route.name,
    start,
    signals,
    turnouts: route.tiles
      .filter(tile => turnouts.has(cellKey(tile)))
      .map(tile => ({
        key: cellKey(tile),
        isDiverging: tile.points === 'diagonal'
      })),
    keys: route.tiles.map(cellKey),
    lockedStates: lockedStates(layout, route)
  }
}

// A route that could never be released, or whose signals cannot all be operated, is left out.
function srkRoutes(
  layout: DeskLayout,
  routes: DeskRoutes,
  { signals, buttons, turnouts }: Omit<SrkTopology, 'routes' | 'problems'>,
  problems: string[]
): SrkRoute[] {
  const signalsByKey = new Map(
    [...signals.values()].map(signal => [signal.key, signal])
  )
  const releasable = new Set(
    [...buttons.values()].flatMap(button =>
      button.action === 'release' ? [button.signal] : []
    )
  )
  return routes.routes.flatMap(route => {
    const result = srkRoute(layout, route, signalsByKey, releasable, turnouts)
    if (typeof result === 'string') {
      problems.push(`Route "${route.name}" is never locked: ${result}`)
      return []
    }
    return [result]
  })
}

// What the tiles of the desk do; an element that cannot be operated does nothing and is listed in
// `problems` (the desk may break the desk rules: they do not stop a file from loading).
export function buildSrkTopology(
  layout: DeskLayout,
  routes: DeskRoutes
): SrkTopology {
  const problems: string[] = []
  const candidates = [
    ...mainSignalCandidates(layout, problems),
    ...shuntingSignalCandidates(layout, problems)
  ]
  problems.push(...unnamedMainSignalProblems(layout))
  const signals = uniqueSignals(candidates, problems)
  const elements = tileElements(layout, candidates, signals, problems)
  return {
    signals,
    ...elements,
    routes: srkRoutes(layout, routes, { signals, ...elements }, problems),
    problems
  }
}
