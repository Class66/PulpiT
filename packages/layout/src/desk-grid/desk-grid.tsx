import clsx from 'clsx'
import {
  memo,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react'
import { columnLabel } from '../desk-layout/column-label.ts'
import {
  cellKey,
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
import type { TileOptions } from '../tile/layers.ts'
import { Tile } from '../tile/tile.tsx'
import { HeaderButton } from '../ui/header-button/header-button.tsx'
import styles from './desk-grid.module.css'

type TilePointerHandler = (
  tile: DeskTile,
  event: PointerEvent<HTMLElement>
) => void

type TileHandler = (tile: DeskTile) => void

// What the parent sets on a tile at runtime; what is not set stays as in the preset.
export type GridTileState = Pick<
  TileOptions,
  | 'routeStraightState'
  | 'routeDiagonalState'
  | 'signalMainColor'
  | 'signalRepeaterColor'
  | 'signalShuntingColor'
  | 'pressed'
  | 'clickable'
>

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
  // Running tiles (route recording): states by cellKey, a click on a tile, a press of its button.
  // A cell with no entry is not drawn again when the others change; one with an entry is, whenever the parent
  // builds a new object for it.
  tileStates?: ReadonlyMap<string, GridTileState>
  onTileClick?: TileHandler
  onTileButtonPress?: TileHandler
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
  state?: GridTileState
  onTileClick?: TileHandler
  onTileButtonPress?: TileHandler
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
  onEmptyCellClick,
  state,
  onTileClick,
  onTileButtonPress
}: DeskCellProps): ReactElement {
  const draggable = tile && onTilePointerDown
  const layers = tile && tileLayers(tile)
  const isSymbolHidden =
    !showsMainSignalSymbols && layers?.signalMain !== undefined
  const cellLabel = `${columnLabel(column)}${row + 1}`
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (!tile) {
      onEmptyCellClick?.({ column, row }, event.currentTarget)
      return
    }
    // A press of the tile's own button is not a click on the tile.
    const isOnButton =
      event.target instanceof Element && event.target.closest('button') !== null
    if (!isOnButton) {
      onTileClick?.(tile)
    }
  }

  return (
    <div
      ref={cellRef}
      className={clsx(
        styles.cell,
        draggable && styles.draggable,
        tile && onTileClick && styles.clickable,
        isTarget && styles.target,
        isLifted && styles.lifted
      )}
      title={cellLabel}
      onPointerDown={
        draggable ? event => onTilePointerDown(tile, event) : undefined
      }
      onClick={
        (tile ? onTileClick : onEmptyCellClick) ? handleClick : undefined
      }
    >
      {tile && layers && (
        <Tile
          {...state}
          layers={layers}
          symbol={isSymbolHidden ? undefined : tile.symbol}
          buttonLabel={`Button ${cellLabel}`}
          onPress={
            onTileButtonPress ? () => onTileButtonPress(tile) : undefined
          }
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
  tileStates,
  onTileClick,
  onTileButtonPress,
  onAddColumn,
  onAddRow,
  onColumnHeaderClick,
  onRowHeaderClick
}: DeskGridProps): ReactElement {
  const tiles = new Map(layout.tiles.map(tile => [cellKey(tile), tile]))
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
            tile={tiles.get(cellKey({ column, row }))}
            cellRef={column === 0 && row === 0 ? originRef : undefined}
            showsMainSignalSymbols={showsMainSignalSymbols}
            isTarget={!!target && sameCell(target, { column, row })}
            isLifted={!!lifted && sameCell(lifted, { column, row })}
            onTilePointerDown={onTilePointerDown}
            onEmptyCellClick={onEmptyCellClick}
            state={tileStates?.get(cellKey({ column, row }))}
            onTileClick={onTileClick}
            onTileButtonPress={onTileButtonPress}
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
