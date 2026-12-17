import { describe, expect, it } from 'vitest'
import { cellAt, type GridGeometry } from './cell-at.ts'

const grid: GridGeometry = {
  left: 100,
  top: 50,
  cellSize: 125,
  columns: 3,
  rows: 2
}

describe('cellAt', () => {
  it('returns the cell anywhere within its area', () => {
    expect(cellAt({ x: 100, y: 50 }, grid)).toEqual({ column: 0, row: 0 })
    expect(cellAt({ x: 224.9, y: 174.9 }, grid)).toEqual({ column: 0, row: 0 })
    expect(cellAt({ x: 225, y: 175 }, grid)).toEqual({ column: 1, row: 1 })
  })

  it('returns null outside the cells', () => {
    expect(cellAt({ x: 99.9, y: 60 }, grid)).toBeNull()
    expect(cellAt({ x: 110, y: 49.9 }, grid)).toBeNull()
    expect(cellAt({ x: 475, y: 60 }, grid)).toBeNull()
    expect(cellAt({ x: 110, y: 300 }, grid)).toBeNull()
  })
})
