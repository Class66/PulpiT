import { describe, expect, it } from 'vitest'
import { snapToCell, type GridGeometry } from './snap.ts'

// 4 columns x 3 rows of 125 px, starting at (100, 50).
const GRID: GridGeometry = {
  left: 100,
  top: 50,
  cellSize: 125,
  columns: 4,
  rows: 3
}

// Top-left corner of a cell.
function corner(column: number, row: number) {
  return { x: 100 + column * 125, y: 50 + row * 125 }
}

describe('snapToCell', () => {
  it('works with a grid at fractional coordinates', () => {
    const grid = { ...GRID, left: 100.4, top: 49.6 }
    expect(snapToCell({ x: 100.4 + 125 + 29.9, y: 49.6 - 29.9 }, grid)).toEqual(
      { column: 1, row: 0 }
    )
    expect(snapToCell({ x: 100.4 + 125 + 30.1, y: 49.6 }, grid)).toBeNull()
  })

  it('lands in the cell at its exact corner', () => {
    expect(snapToCell(corner(2, 1), GRID)).toEqual({ column: 2, row: 1 })
  })

  it.each([
    ['left', -30, 0],
    ['right', 30, 0],
    ['up', 0, -30],
    ['down', 0, 30],
    ['diagonally', 30, -30]
  ])('lands in the cell exactly 30 px %s of it', (_, dx, dy) => {
    const { x, y } = corner(1, 1)
    expect(snapToCell({ x: x + dx, y: y + dy }, GRID)).toEqual({
      column: 1,
      row: 1
    })
  })

  it.each([
    ['left', -31, 0],
    ['right', 31, 0],
    ['up', 0, -31],
    ['down', 0, 31],
    ['between cells', 62, 62]
  ])('misses when 31 px or more %s', (_, dx, dy) => {
    const { x, y } = corner(1, 1)
    expect(snapToCell({ x: x + dx, y: y + dy }, GRID)).toBeNull()
  })

  it('needs both axes within the tolerance', () => {
    const { x, y } = corner(1, 1)
    expect(snapToCell({ x: x + 10, y: y + 40 }, GRID)).toBeNull()
  })

  it('lands in the next cell when closer to its corner', () => {
    const { x, y } = corner(1, 1)
    expect(snapToCell({ x: x + 100, y: y + 110 }, GRID)).toEqual({
      column: 2,
      row: 2
    })
  })

  it.each([
    ['left of the first column', { x: 100 - 125, y: 50 }],
    ['above the first row', { x: 100, y: 50 - 125 }],
    ['right of the last column', corner(4, 0)],
    ['below the last row', corner(0, 3)]
  ])('misses %s, even next to an edge cell', (_, point) => {
    expect(snapToCell(point, GRID)).toBeNull()
  })

  it('lands in edge cells within the tolerance outside the grid', () => {
    expect(snapToCell({ x: 100 - 20, y: 50 - 20 }, GRID)).toEqual({
      column: 0,
      row: 0
    })
    const last = corner(3, 2)
    expect(snapToCell({ x: last.x + 20, y: last.y + 20 }, GRID)).toEqual({
      column: 3,
      row: 2
    })
  })

  it('accepts another tolerance', () => {
    const { x, y } = corner(0, 0)
    expect(snapToCell({ x: x + 40, y }, GRID, 50)).toEqual({
      column: 0,
      row: 0
    })
  })
})
