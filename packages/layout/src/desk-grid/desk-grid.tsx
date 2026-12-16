import type { ReactElement } from 'react'
import { columnLabel } from '../desk-layout/column-label.ts'
import type { DeskLayout, DeskTile } from '../desk-layout/desk-layout.ts'
import type { TileLayers } from '../tile/layers.ts'
import { Tile } from '../tile/tile.tsx'
import { tilePresets } from '../tile-presets/tile-presets.ts'
import styles from './desk-grid.module.css'

type DeskGridProps = {
  layout: DeskLayout
  showHeaders?: boolean
}

type DeskCellProps = {
  column: number
  row: number
  tile?: DeskTile
}

function indexes(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

function DeskCell({ column, row, tile }: DeskCellProps): ReactElement {
  const layers: TileLayers | undefined = tile && tilePresets[tile.preset]
  return (
    <div className={styles.cell} title={`${columnLabel(column)}${row + 1}`}>
      {layers && <Tile layers={layers} />}
    </div>
  )
}

// Read-only desk: tiles in their default state at their cells, with optional sticky headers.
// The headers stick to the nearest scrolling ancestor.
export function DeskGrid({
  layout,
  showHeaders = true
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
          />
        ))
      ])}
    </div>
  )
}
