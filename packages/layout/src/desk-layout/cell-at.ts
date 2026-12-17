import type { Cell } from './desk-layout.ts'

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

// The cell containing the point, or null outside the cells.
export function cellAt(point: Point, grid: GridGeometry): Cell | null {
  const column = Math.floor((point.x - grid.left) / grid.cellSize)
  const row = Math.floor((point.y - grid.top) / grid.cellSize)
  if (column < 0 || column >= grid.columns || row < 0 || row >= grid.rows) {
    return null
  }
  return { column, row }
}
