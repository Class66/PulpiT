import {
  moveTile,
  placeTile,
  removeTile,
  type Cell,
  type DeskLayout
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { Point } from '@pulpit/layout/desk-layout/cell-at.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'

export type DragSource =
  | { kind: 'drawer'; preset: TilePresetName }
  | { kind: 'grid'; preset: TilePresetName; from: Cell }

type Rect = { left: number; top: number; right: number; bottom: number }

export function contains(rect: Rect, { x, y }: Point): boolean {
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom
}

// The desk after a drop, or null when the ghost has to go back and nothing changes.
export function dropTile(
  layout: DeskLayout,
  source: DragSource,
  target: Cell | null,
  overGrid: boolean
): DeskLayout | null {
  if (target) {
    return source.kind === 'drawer'
      ? placeTile(layout, target, source.preset)
      : moveTile(layout, source.from, target)
  }
  // A grid tile dropped outside the grid is removed.
  if (source.kind === 'grid' && !overGrid) {
    return removeTile(layout, source.from)
  }
  return null
}
