import type { Cell } from './desk-layout.ts'

// Largest distance, in px and in each axis, between a dropped tile and the cell it lands in.
export const SNAP_TOLERANCE = 30

export type Point = { x: number; y: number }

// left/top: the top-left corner of cell A1 (not of the headers), in the same coordinates as the point,
// e.g. viewport px from getBoundingClientRect, which already accounts for scrolling.
export type GridGeometry = {
  left: number
  top: number
  cellSize: number
  columns: number
  rows: number
}

function nearestIndex(
  offset: number,
  cellSize: number,
  count: number,
  tolerance: number
): number | null {
  // + 0 turns -0 (from rounding a small negative offset) into 0.
  const index = Math.round(offset / cellSize) + 0
  if (index < 0 || index >= count) {
    return null
  }
  return Math.abs(offset - index * cellSize) <= tolerance ? index : null
}

// The cell whose top-left corner is within the tolerance of the dropped tile's top-left corner, in both axes.
export function snapToCell(
  point: Point,
  grid: GridGeometry,
  tolerance = SNAP_TOLERANCE
): Cell | null {
  const column = nearestIndex(
    point.x - grid.left,
    grid.cellSize,
    grid.columns,
    tolerance
  )
  const row = nearestIndex(
    point.y - grid.top,
    grid.cellSize,
    grid.rows,
    tolerance
  )
  if (column === null || row === null) {
    return null
  }
  return { column, row }
}
