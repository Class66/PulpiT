import type { TileLayers } from '../tile/layers.ts'
import {
  backgroundPresetNames,
  tilePresets,
  type TilePresetName
} from '../tile-presets/tile-presets.ts'

export const DESK_LAYOUT_VERSION = 1
export const MIN_DESK_SIZE = 1
export const MAX_DESK_COLUMNS = 75
export const MAX_DESK_ROWS = 25

// 0-based; column 0 is labelled A, row 0 is labelled 1.
export type Cell = { column: number; row: number }

export type DeskTile = Cell & {
  preset: TilePresetName
  // A background-only preset whose background replaces the one of `preset`.
  background?: TilePresetName
}

export type DeskLayout = {
  version: typeof DESK_LAYOUT_VERSION
  columns: number
  rows: number
  // Sorted by row, then column; at most one tile per cell.
  tiles: readonly DeskTile[]
}

// A layout as read from a file or localStorage, before its rules are checked.
export type DeskLayoutFile = {
  version: number
  columns: number
  rows: number
  tiles: readonly (Cell & { preset: string; background?: string })[]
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

  const tiles: DeskTile[] = []
  const taken = new Set<string>()
  for (const [index, entry] of file.tiles.entries()) {
    const { column, row, preset, background } = entry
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
    taken.add(key)
    // Copied field by field, so unknown fields are dropped.
    tiles.push({
      column,
      row,
      preset,
      ...(background !== undefined && { background })
    })
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    layout: {
      version: DESK_LAYOUT_VERSION,
      columns: file.columns,
      rows: file.rows,
      tiles: sortTiles(tiles)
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
  return { version: DESK_LAYOUT_VERSION, columns, rows, tiles }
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
// or empty without one. Other tiles keep their preset and always have a background.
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
  const { column, row, preset } = tile
  const own = tileLayers({ preset }).background
  const next: DeskTile =
    tileLayers({ preset: background }).background === own
      ? { column, row, preset }
      : { column, row, preset, background }
  if (next.background === tile.background) {
    return layout
  }
  const others = layout.tiles.filter(other => !sameCell(other, cell))
  return { ...layout, tiles: sortTiles([...others, next]) }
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
