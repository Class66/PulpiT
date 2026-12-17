import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { contains, dropTile, type DragSource } from './tile-drop.ts'

const from = { column: 0, row: 0 }
const to = { column: 1, row: 1 }
const desk = placeTile(createDesk(3, 3), from, 'horizontal')
const fromDrawer: DragSource = { kind: 'drawer', preset: 'vertical' }
const fromGrid: DragSource = { kind: 'grid', preset: 'horizontal', from }

describe('dropTile', () => {
  it('places a drawer tile, replacing the one in the cell', () => {
    expect(dropTile(desk, fromDrawer, from, true)?.tiles).toEqual([
      { ...from, preset: 'vertical' }
    ])
  })

  it('returns a drawer tile dropped without a target', () => {
    expect(dropTile(desk, fromDrawer, null, true)).toBeNull()
    expect(dropTile(desk, fromDrawer, null, false)).toBeNull()
  })

  it('moves a grid tile to the target', () => {
    expect(dropTile(desk, fromGrid, to, true)?.tiles).toEqual([
      { ...to, preset: 'horizontal' }
    ])
  })

  it('keeps the desk when a grid tile is dropped on its own cell', () => {
    expect(dropTile(desk, fromGrid, from, true)).toBe(desk)
  })

  it('returns a grid tile dropped over the grid without a target', () => {
    expect(dropTile(desk, fromGrid, null, true)).toBeNull()
  })

  it('removes a grid tile dropped outside the grid', () => {
    expect(dropTile(desk, fromGrid, null, false)?.tiles).toEqual([])
  })
})

describe('contains', () => {
  const rect = { left: 0, top: 0, right: 10, bottom: 10 }

  it('includes the top-left edge and excludes the bottom-right one', () => {
    expect(contains(rect, { x: 0, y: 0 })).toBe(true)
    expect(contains(rect, { x: 10, y: 5 })).toBe(false)
    expect(contains(rect, { x: 5, y: -1 })).toBe(false)
  })
})
