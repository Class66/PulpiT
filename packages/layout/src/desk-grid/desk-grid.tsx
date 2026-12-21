import clsx from 'clsx'
import {
  memo,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react'
import { columnLabel } from '../desk-layout/column-label.ts'
import {
  isValidDeskColumns,
  isValidDeskRows,
  MAX_DESK_COLUMNS,
  MAX_DESK_ROWS,
  sameCell,
  tileLayers,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '../desk-layout/desk-layout.ts'
import { Tile } from '../tile/tile.tsx'
import { HeaderButton } from '../ui/header-button/header-button.tsx'
import styles from './desk-grid.module.css'

type TilePointerHandler = (
  tile: DeskTile,
  event: PointerEvent<HTMLElement>
) => void

type CellClickHandler = (cell: Cell, element: HTMLElement) => void

type HeaderClickHandler = (index: number, element: HTMLElement) => void

type DeskGridProps = {
  layout: DeskLayout
  showHeaders?: boolean
  // The desk app hides them: they only help while designing.
  showsMainSignalSymbols?: boolean
  // The rest serves editing; without it the grid is read-only.
  originRef?: Ref<HTMLDivElement>
  target?: Cell
  lifted?: Cell
  onTilePointerDown?: TilePointerHandler
  onEmptyCellClick?: CellClickHandler
  onAddColumn?: () => void
  onAddRow?: () => void
  onColumnHeaderClick?: HeaderClickHandler
  onRowHeaderClick?: HeaderClickHandler
}

type DeskCellProps = {
  column: number
  row: number
  tile?: DeskTile
  cellRef?: Ref<HTMLDivElement>
  showsMainSignalSymbols: boolean
  isTarget: boolean
  isLifted: boolean
  onTilePointerDown?: TilePointerHandler
  onEmptyCellClick?: CellClickHandler
}

function indexes(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

function headerLabel(
  label: string,
  name: string,
  index: number,
  onClick: HeaderClickHandler | undefined
): ReactNode {
  if (!onClick) {
    return label
  }
  return (
    <HeaderButton
      aria-label={name}
      onClick={event => onClick(index, event.currentTarget)}
    >
      {label}
    </HeaderButton>
  )
}

type AddButtonProps = {
  line: 'column' | 'row'
  max: number
  canAdd: boolean
  onClick?: () => void
}

// The + that adds a column or row at the end of the desk.
function AddButton({
  line,
  max,
  canAdd,
  onClick
}: AddButtonProps): ReactElement {
  const label = `Add ${line}`
  return (
    <HeaderButton
      aria-label={label}
      title={canAdd ? label : `At most ${max} ${line}s`}
      disabled={!canAdd}
      onClick={onClick}
    >
      +
    </HeaderButton>
  )
}

// The tracks of one direction: the header, the cells and the + button.
function gridTracks(
  cells: number,
  hasHeader: boolean,
  hasAddButton: boolean
): string {
  const header = 'var(--desk-header-size)'
  return [
    hasHeader && header,
    `repeat(${cells}, var(--tile-size))`,
    hasAddButton && header
  ]
    .filter(Boolean)
    .join(' ')
}

// Memoized: moving the drop target changes two cells, not all of them.
const DeskCell = memo(function DeskCell({
  column,
  row,
  tile,
  cellRef,
  showsMainSignalSymbols,
  isTarget,
  isLifted,
  onTilePointerDown,
  onEmptyCellClick
}: DeskCellProps): ReactElement {
  const draggable = tile && onTilePointerDown
  const layers = tile && tileLayers(tile)
  const isSymbolHidden =
    !showsMainSignalSymbols && layers?.signalMain !== undefined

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
      onClick={
        !tile && onEmptyCellClick
          ? event => onEmptyCellClick({ column, row }, event.currentTarget)
          : undefined
      }
    >
      {tile && layers && (
        <Tile
          layers={layers}
          symbol={isSymbolHidden ? undefined : tile.symbol}
        />
      )}
    </div>
  )
})

// Desk: tiles in their default state at their cells, with optional sticky headers.
// The headers stick to the nearest scrolling ancestor.
export function DeskGrid({
  layout,
  showHeaders = true,
  showsMainSignalSymbols = true,
  originRef,
  target,
  lifted,
  onTilePointerDown,
  onEmptyCellClick,
  onAddColumn,
  onAddRow,
  onColumnHeaderClick,
  onRowHeaderClick
}: DeskGridProps): ReactElement {
  const tiles = new Map(
    layout.tiles.map(tile => [`${tile.column},${tile.row}`, tile])
  )
  const columns = indexes(layout.columns)
  const rows = indexes(layout.rows)
  const hasAddColumn = showHeaders && !!onAddColumn
  const hasAddRow = showHeaders && !!onAddRow

  return (
    <div
      className={styles.grid}
      style={{
        gridTemplateColumns: gridTracks(
          layout.columns,
          showHeaders,
          hasAddColumn
        ),
        gridTemplateRows: gridTracks(layout.rows, showHeaders, hasAddRow)
      }}
      aria-label={`Desk, ${layout.columns} columns by ${layout.rows} rows`}
    >
      {showHeaders && <div className={styles.corner} />}
      {showHeaders &&
        columns.map(column => (
          <div key={`column-${column}`} className={styles.columnHeader}>
            {headerLabel(
              columnLabel(column),
              `Column ${columnLabel(column)}`,
              column,
              onColumnHeaderClick
            )}
          </div>
        ))}
      {hasAddColumn && (
        <div className={styles.columnHeader}>
          <AddButton
            line="column"
            max={MAX_DESK_COLUMNS}
            canAdd={isValidDeskColumns(layout.columns + 1)}
            onClick={onAddColumn}
          />
        </div>
      )}
      {rows.map(row => [
        showHeaders && (
          <div key={`row-${row}`} className={styles.rowHeader}>
            {headerLabel(
              String(row + 1),
              `Row ${row + 1}`,
              row,
              onRowHeaderClick
            )}
          </div>
        ),
        ...columns.map(column => (
          <DeskCell
            key={`${column},${row}`}
            column={column}
            row={row}
            tile={tiles.get(`${column},${row}`)}
            cellRef={column === 0 && row === 0 ? originRef : undefined}
            showsMainSignalSymbols={showsMainSignalSymbols}
            isTarget={!!target && sameCell(target, { column, row })}
            isLifted={!!lifted && sameCell(lifted, { column, row })}
            onTilePointerDown={onTilePointerDown}
            onEmptyCellClick={onEmptyCellClick}
          />
        )),
        // Keeps the next row from flowing into the + column.
        hasAddColumn && <div key={`row-end-${row}`} />
      ])}
      {hasAddRow && (
        <div className={styles.rowHeader}>
          <AddButton
            line="row"
            max={MAX_DESK_ROWS}
            canAdd={isValidDeskRows(layout.rows + 1)}
            onClick={onAddRow}
          />
        </div>
      )}
    </div>
  )
}
