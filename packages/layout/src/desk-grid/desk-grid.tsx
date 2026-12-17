import clsx from 'clsx'
import { memo, type PointerEvent, type ReactElement, type Ref } from 'react'
import { columnLabel } from '../desk-layout/column-label.ts'
import {
  sameCell,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '../desk-layout/desk-layout.ts'
import type { TileLayers } from '../tile/layers.ts'
import { Tile } from '../tile/tile.tsx'
import { tilePresets } from '../tile-presets/tile-presets.ts'
import styles from './desk-grid.module.css'

type TilePointerHandler = (
  tile: DeskTile,
  event: PointerEvent<HTMLElement>
) => void

type DeskGridProps = {
  layout: DeskLayout
  showHeaders?: boolean
  // The rest serves editing; without it the grid is read-only.
  originRef?: Ref<HTMLDivElement>
  target?: Cell
  lifted?: Cell
  onTilePointerDown?: TilePointerHandler
}

type DeskCellProps = {
  column: number
  row: number
  tile?: DeskTile
  cellRef?: Ref<HTMLDivElement>
  isTarget: boolean
  isLifted: boolean
  onTilePointerDown?: TilePointerHandler
}

function indexes(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

// Memoized: moving the drop target changes two cells, not all of them.
const DeskCell = memo(function DeskCell({
  column,
  row,
  tile,
  cellRef,
  isTarget,
  isLifted,
  onTilePointerDown
}: DeskCellProps): ReactElement {
  const layers: TileLayers | undefined = tile && tilePresets[tile.preset]
  const draggable = tile && onTilePointerDown

  return (
    <div
      ref={cellRef}
      className={clsx(
        styles.cell,
        draggable && styles.draggable,
        isTarget && styles.target,
        isLifted && styles.lifted
      )}
      title={`${columnLabel(column)}${row + 1}`}
      onPointerDown={
        draggable ? event => onTilePointerDown(tile, event) : undefined
      }
    >
      {layers && <Tile layers={layers} />}
    </div>
  )
})

// Desk: tiles in their default state at their cells, with optional sticky headers.
// The headers stick to the nearest scrolling ancestor.
export function DeskGrid({
  layout,
  showHeaders = true,
  originRef,
  target,
  lifted,
  onTilePointerDown
}: DeskGridProps): ReactElement {
  const tiles = new Map(
    layout.tiles.map(tile => [`${tile.column},${tile.row}`, tile])
  )
  const columns = indexes(layout.columns)
  const rows = indexes(layout.rows)
  const header = showHeaders ? 'var(--desk-header-size) ' : ''

  return (
    <div
      className={styles.grid}
      style={{
        gridTemplateColumns: `${header}repeat(${layout.columns}, var(--tile-size))`,
        gridTemplateRows: `${header}repeat(${layout.rows}, var(--tile-size))`
      }}
      aria-label={`Desk, ${layout.columns} columns by ${layout.rows} rows`}
    >
      {showHeaders && <div className={styles.corner} />}
      {showHeaders &&
        columns.map(column => (
          <div key={`column-${column}`} className={styles.columnHeader}>
            {columnLabel(column)}
          </div>
        ))}
      {rows.map(row => [
        showHeaders && (
          <div key={`row-${row}`} className={styles.rowHeader}>
            {row + 1}
          </div>
        ),
        ...columns.map(column => (
          <DeskCell
            key={`${column},${row}`}
            column={column}
            row={row}
            tile={tiles.get(`${column},${row}`)}
            cellRef={column === 0 && row === 0 ? originRef : undefined}
            isTarget={!!target && sameCell(target, { column, row })}
            isLifted={!!lifted && sameCell(lifted, { column, row })}
            onTilePointerDown={onTilePointerDown}
          />
        ))
      ])}
    </div>
  )
}
