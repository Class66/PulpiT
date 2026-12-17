import {
  moveTile,
  placeTile,
  removeTile,
  sameCell,
  tileAt,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { Point } from '@pulpit/layout/desk-layout/cell-at.ts'
import {
  backgroundPresetNames,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'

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

// The tile a drop on the target would replace, when the user has to confirm it
// first. A background-only tile is not worth asking about.
export function replacedTile(
  layout: DeskLayout,
  source: DragSource,
  target: Cell | null
): DeskTile | undefined {
  if (!target) {
    return undefined
  }
  const tile = tileAt(layout, target)
  if (!tile || backgroundPresetNames.includes(tile.preset)) {
    return undefined
  }
  if (source.kind === 'grid' && sameCell(source.from, target)) {
    return undefined
  }
  // The same preset from the drawer changes nothing.
  if (source.kind === 'drawer' && tile.preset === source.preset) {
    return undefined
  }
  return tile
}
