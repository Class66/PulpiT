import type { TileLayers } from '../tile/layers.ts'
import { symbolPlacement } from '../tile/symbol-placement.ts'
import {
  backgroundPresetNames,
  tilePresets,
  type TilePresetName
} from '../tile-presets/tile-presets.ts'
import {
  moveRouteTiles,
  parseRoutes,
  type DeskRoute,
  type DeskRouteFile
} from './desk-routes.ts'
import { isValidLabel } from './label.ts'

export const DESK_LAYOUT_VERSION = 1
export const MIN_DESK_SIZE = 1
export const MAX_DESK_COLUMNS = 75
export const MAX_DESK_ROWS = 25
export const MAX_SYMBOL_LENGTH = 8

// 0-based; column 0 is labelled A, row 0 is labelled 1.
export type Cell = { column: number; row: number }

export type DeskTile = Cell & {
  preset: TilePresetName
  // A background-only preset whose background replaces the one of `preset`.
  background?: TilePresetName
  // A label drawn on the tile (see isValidSymbol); only on presets with a place for it.
  symbol?: string
}

export type DeskLayout = {
  version: typeof DESK_LAYOUT_VERSION
  columns: number
  rows: number
  // The background-only preset of the cells of an added column or row; null leaves them empty.
  // Desks saved before the field existed copy the neighbouring cell instead.
  fill?: TilePresetName | null
  // Sorted by row, then column; at most one tile per cell.
  tiles: readonly DeskTile[]
  // Recorded routes (desk-routes.ts); absent when there are none.
  routes?: readonly DeskRoute[]
}

// A layout as read from a file or localStorage, before its rules are checked.
export type DeskLayoutFile = {
  version: number
  columns: number
  rows: number
  fill?: string | null
  tiles: readonly (Cell & {
    preset: string
    background?: string
    symbol?: string
  })[]
  routes?: readonly DeskRouteFile[]
}

export type ParseResult =
  | { ok: true; layout: DeskLayout }
  | { ok: false; errors: string[] }

function isIntegerFrom(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

export function isValidDeskColumns(value: number): boolean {
  return isIntegerFrom(value, MIN_DESK_SIZE, MAX_DESK_COLUMNS)
}

export function isValidDeskRows(value: number): boolean {
  return isIntegerFrom(value, MIN_DESK_SIZE, MAX_DESK_ROWS)
}

export function isTilePresetName(value: string): value is TilePresetName {
  // Own keys only, so 'toString' or '__proto__' never pass.
  return Object.hasOwn(tilePresets, value)
}

export function isBackgroundPresetName(value: string): value is TilePresetName {
  return isTilePresetName(value) && backgroundPresetNames.includes(value)
}

// Presets with a straight route, and diagonal shunting signal tiles, have a place for a symbol.
export function canHaveSymbol(preset: TilePresetName): boolean {
  return symbolPlacement(tilePresets[preset]) !== undefined
}

export function isValidSymbol(value: unknown): value is string {
  return isValidLabel(value, MAX_SYMBOL_LENGTH)
}

// Optional fields only when set, so a tile never holds `undefined`.
function deskTile({
  column,
  row,
  preset,
  background,
  symbol
}: DeskTile): DeskTile {
  return {
    column,
    row,
    preset,
    ...(background !== undefined && { background }),
    ...(symbol !== undefined && { symbol })
  }
}

// What a tile draws: its preset, with the background chosen for it, if any.
export function tileLayers({
  preset,
  background
}: Pick<DeskTile, 'preset' | 'background'>): TileLayers {
  const layers: TileLayers = tilePresets[preset]
  if (!background) {
    return layers
  }
  const chosen: TileLayers = tilePresets[background]
  return { ...layers, background: chosen.background }
}

// The background-only preset that looks like the tile's background.
export function backgroundOf(tile: DeskTile): TilePresetName | undefined {
  const file = tileLayers(tile).background
  return backgroundPresetNames.find(
    name => tileLayers({ preset: name }).background === file
  )
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.column === b.column && a.row === b.row
}

function isInGrid(
  { columns, rows }: { columns: number; rows: number },
  { column, row }: Cell
): boolean {
  return column >= 0 && row >= 0 && column < columns && row < rows
}

function sortTiles(tiles: readonly DeskTile[]): DeskTile[] {
  return [...tiles].sort((a, b) => a.row - b.row || a.column - b.column)
}

// The tile takes the place of the one in its cell.
function putTile(layout: DeskLayout, tile: DeskTile): DeskLayout {
  const others = layout.tiles.filter(other => !sameCell(other, tile))
  return { ...layout, tiles: sortTiles([...others, tile]) }
}

function assertInGrid(layout: DeskLayout, cell: Cell): void {
  if (!isInGrid(layout, cell)) {
    throw new RangeError(
      `Cell (${cell.column}, ${cell.row}) is outside the ${layout.columns} x ${layout.rows} grid`
    )
  }
}

// The file is assumed to have the right shape; only the desk rules are checked.
export function parseDeskLayout(file: DeskLayoutFile): ParseResult {
  const errors: string[] = []
  if (file.version !== DESK_LAYOUT_VERSION) {
    errors.push(`version: expected ${DESK_LAYOUT_VERSION}, got ${file.version}`)
  }
  if (!isValidDeskColumns(file.columns)) {
    errors.push(
      `columns: expected ${MIN_DESK_SIZE} to ${MAX_DESK_COLUMNS}, got ${file.columns}`
    )
  }
  if (!isValidDeskRows(file.rows)) {
    errors.push(
      `rows: expected ${MIN_DESK_SIZE} to ${MAX_DESK_ROWS}, got ${file.rows}`
    )
  }

  const { fill } = file
  const fillValid =
    fill === undefined || fill === null || isBackgroundPresetName(fill)
  if (!fillValid) {
    errors.push(`fill: unknown background "${fill}"`)
  }

  const tiles: DeskTile[] = []
  const taken = new Set<string>()
  for (const [index, entry] of file.tiles.entries()) {
    const { column, row, preset, background, symbol } = entry
    const at = `tiles[${index}]`
    const key = `${column},${row}`
    if (!isInGrid(file, { column, row })) {
      errors.push(`${at}: (${column}, ${row}) is outside the grid`)
      continue
    }
    if (taken.has(key)) {
      errors.push(`${at}: another tile is already at (${column}, ${row})`)
      continue
    }
    if (!isTilePresetName(preset)) {
      errors.push(`${at}: unknown preset "${preset}"`)
      continue
    }
    if (background !== undefined && !isBackgroundPresetName(background)) {
      errors.push(`${at}: unknown background "${background}"`)
      continue
    }
    if (symbol !== undefined && !isValidSymbol(symbol)) {
      errors.push(
        `${at}: symbol must be 1 to ${MAX_SYMBOL_LENGTH} characters, not blank`
      )
      continue
    }
    if (symbol !== undefined && !canHaveSymbol(preset)) {
      errors.push(`${at}: preset "${preset}" cannot have a symbol`)
      continue
    }
    taken.add(key)
    // Copied field by field, so unknown fields are dropped.
    tiles.push(deskTile({ column, row, preset, background, symbol }))
  }

  const { routes, errors: routeErrors } = parseRoutes(file.routes ?? [], cell =>
    isInGrid(file, cell)
  )
  errors.push(...routeErrors)

  // !fillValid already added an error; testing it here narrows the type of fill.
  if (!fillValid || errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    layout: {
      version: DESK_LAYOUT_VERSION,
      columns: file.columns,
      rows: file.rows,
      ...(fill !== undefined && { fill }),
      tiles: sortTiles(tiles),
      ...(routes.length > 0 && { routes })
    }
  }
}

// With a fill preset every cell gets that tile, otherwise the desk is empty.
export function createDesk(
  columns: number,
  rows: number,
  fill?: TilePresetName
): DeskLayout {
  if (!isValidDeskColumns(columns) || !isValidDeskRows(rows)) {
    throw new RangeError(`Invalid desk size: ${columns} x ${rows}`)
  }
  const tiles: DeskTile[] = fill
    ? Array.from({ length: columns * rows }, (_, index) => ({
        column: index % columns,
        row: Math.floor(index / columns),
        preset: fill
      }))
    : []
  return {
    version: DESK_LAYOUT_VERSION,
    columns,
    rows,
    fill: fill ?? null,
    tiles
  }
}

export function tileAt(layout: DeskLayout, cell: Cell): DeskTile | undefined {
  return layout.tiles.find(tile => sameCell(tile, cell))
}

// A tile already in the cell is replaced; placing the same preset again changes nothing.
export function placeTile(
  layout: DeskLayout,
  cell: Cell,
  preset: TilePresetName
): DeskLayout {
  assertInGrid(layout, cell)
  if (tileAt(layout, cell)?.preset === preset) {
    return layout
  }
  const others = layout.tiles.filter(tile => !sameCell(tile, cell))
  return {
    ...layout,
    tiles: sortTiles([
      ...others,
      { column: cell.column, row: cell.row, preset }
    ])
  }
}

// A tile already in the target cell is replaced; moving from an empty cell changes nothing.
export function moveTile(layout: DeskLayout, from: Cell, to: Cell): DeskLayout {
  assertInGrid(layout, from)
  assertInGrid(layout, to)
  const moving = tileAt(layout, from)
  if (!moving || sameCell(from, to)) {
    return layout
  }
  const others = layout.tiles.filter(
    tile => !sameCell(tile, from) && !sameCell(tile, to)
  )
  return {
    ...layout,
    tiles: sortTiles([...others, { ...moving, column: to.column, row: to.row }])
  }
}

// An empty cell and a background-only tile become the chosen background preset,
// or empty without one. Other tiles keep their preset and symbol, and always have a background.
export function setBackground(
  layout: DeskLayout,
  cell: Cell,
  background: TilePresetName | undefined
): DeskLayout {
  assertInGrid(layout, cell)
  const tile = tileAt(layout, cell)
  if (!tile || backgroundPresetNames.includes(tile.preset)) {
    return background
      ? placeTile(layout, cell, background)
      : removeTile(layout, cell)
  }
  if (!background) {
    return layout
  }
  const own = tileLayers({ preset: tile.preset }).background
  const chosen =
    tileLayers({ preset: background }).background === own
      ? undefined
      : background
  if (chosen === tile.background) {
    return layout
  }
  return putTile(layout, deskTile({ ...tile, background: chosen }))
}

// Control characters are dropped and the value is cut to MAX_SYMBOL_LENGTH; a blank one removes
// the symbol. A cell without a tile, or a tile without a place for a symbol, stays as it is.
export function setSymbol(
  layout: DeskLayout,
  cell: Cell,
  value: string
): DeskLayout {
  assertInGrid(layout, cell)
  const tile = tileAt(layout, cell)
  if (!tile || !canHaveSymbol(tile.preset)) {
    return layout
  }
  const cleaned = value.replace(/\p{Cc}/gu, '').slice(0, MAX_SYMBOL_LENGTH)
  const symbol = cleaned.trim() === '' ? undefined : cleaned
  if (symbol === tile.symbol) {
    return layout
  }
  return putTile(layout, deskTile({ ...tile, symbol }))
}

// The background-only tiles of new cells, each given with the cell it grows out of.
function newTiles(
  layout: DeskLayout,
  cells: readonly { cell: Cell; neighbour: Cell }[]
): DeskTile[] {
  return cells.flatMap(({ cell, neighbour }) => {
    let preset = layout.fill
    if (preset === undefined) {
      const tile = tileAt(layout, neighbour)
      preset = tile && backgroundOf(tile)
    }
    return preset ? [{ ...cell, preset }] : []
  })
}

// The new column comes after the last one, filled as described at DeskLayout.fill.
export function addColumn(layout: DeskLayout): DeskLayout {
  const columns = layout.columns + 1
  if (!isValidDeskColumns(columns)) {
    throw new RangeError(`A desk has at most ${MAX_DESK_COLUMNS} columns`)
  }
  const added = newTiles(
    layout,
    Array.from({ length: layout.rows }, (_, row) => ({
      cell: { column: layout.columns, row },
      neighbour: { column: layout.columns - 1, row }
    }))
  )
  return { ...layout, columns, tiles: sortTiles([...layout.tiles, ...added]) }
}

// The new row comes after the last one, filled as described at DeskLayout.fill.
export function addRow(layout: DeskLayout): DeskLayout {
  const rows = layout.rows + 1
  if (!isValidDeskRows(rows)) {
    throw new RangeError(`A desk has at most ${MAX_DESK_ROWS} rows`)
  }
  const added = newTiles(
    layout,
    Array.from({ length: layout.columns }, (_, column) => ({
      cell: { column, row: layout.rows },
      neighbour: { column, row: layout.rows - 1 }
    }))
  )
  return { ...layout, rows, tiles: sortTiles([...layout.tiles, ...added]) }
}

export function tilesInColumn(layout: DeskLayout, column: number): number {
  return layout.tiles.filter(tile => tile.column === column).length
}

export function tilesInRow(layout: DeskLayout, row: number): number {
  return layout.tiles.filter(tile => tile.row === row).length
}

// Its tiles are dropped; the tiles to the right move one column left.
export function removeColumn(layout: DeskLayout, column: number): DeskLayout {
  assertInGrid(layout, { column, row: 0 })
  const columns = layout.columns - 1
  if (!isValidDeskColumns(columns)) {
    throw new RangeError(`A desk has at least ${MIN_DESK_SIZE} column`)
  }
  const tiles = layout.tiles
    .filter(tile => tile.column !== column)
    .map(tile =>
      tile.column > column ? { ...tile, column: tile.column - 1 } : tile
    )
  const routes =
    layout.routes &&
    moveRouteTiles(layout.routes, cell => {
      if (cell.column === column) {
        return undefined
      }
      return cell.column > column ? { ...cell, column: cell.column - 1 } : cell
    })
  return {
    ...layout,
    columns,
    tiles: sortTiles(tiles),
    ...(routes && { routes })
  }
}

// Its tiles are dropped; the tiles below move one row up.
export function removeRow(layout: DeskLayout, row: number): DeskLayout {
  assertInGrid(layout, { column: 0, row })
  const rows = layout.rows - 1
  if (!isValidDeskRows(rows)) {
    throw new RangeError(`A desk has at least ${MIN_DESK_SIZE} row`)
  }
  const tiles = layout.tiles
    .filter(tile => tile.row !== row)
    .map(tile => (tile.row > row ? { ...tile, row: tile.row - 1 } : tile))
  const routes =
    layout.routes &&
    moveRouteTiles(layout.routes, cell => {
      if (cell.row === row) {
        return undefined
      }
      return cell.row > row ? { ...cell, row: cell.row - 1 } : cell
    })
  return { ...layout, rows, tiles: sortTiles(tiles), ...(routes && { routes }) }
}

// Removing from an empty cell changes nothing.
export function removeTile(layout: DeskLayout, cell: Cell): DeskLayout {
  assertInGrid(layout, cell)
  if (!tileAt(layout, cell)) {
    return layout
  }
  return {
    ...layout,
    tiles: layout.tiles.filter(tile => !sameCell(tile, cell))
  }
}
