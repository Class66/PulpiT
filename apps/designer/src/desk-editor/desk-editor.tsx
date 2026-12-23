import clsx from 'clsx'
import {
  useCallback,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement
} from 'react'
import { DeskGrid } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import { columnLabel } from '@pulpit/layout/desk-layout/column-label.ts'
import {
  addColumn,
  addRow,
  isValidDeskColumns,
  isValidDeskRows,
  removeColumn,
  removeRow,
  setBackground,
  setSymbol,
  tileAt,
  tileLayers,
  tilesInColumn,
  tilesInRow,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { DeskLine } from '@pulpit/layout/desk-routes/routes-after-desk-change.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Tile } from '@pulpit/layout/tile/tile.tsx'
import { ConfirmDialog } from '@pulpit/layout/ui/confirm-dialog/confirm-dialog.tsx'
import { TileMenu } from '../tile-menu/tile-menu.tsx'
import styles from './desk-editor.module.css'
import { TileDrawer } from '../tile-drawer/tile-drawer.tsx'
import { RETURN_MS, useTileDrag } from '../drag-drop/use-tile-drag.ts'
import { HeaderMenu } from '../header-menu/header-menu.tsx'

type DeskEditorProps = {
  layout: DeskLayout
  tilesOpen: boolean
  // Must be stable: the drawer that gets it is memoized.
  onTilesOpen: () => void
  // `removed` is the column or row the change took out of the desk.
  onChange: (layout: DeskLayout, removed?: DeskLine) => void
}

function lineName({ axis, index }: DeskLine): string {
  return axis === 'column' ? `column ${columnLabel(index)}` : `row ${index + 1}`
}

function deleteMessage(line: DeskLine, tiles: number): string {
  const content = tiles === 1 ? 'tile' : `${tiles} tiles`
  return `The ${lineName(line)} and its ${content} will be deleted.`
}

export function DeskEditor({
  layout,
  tilesOpen,
  onTilesOpen,
  onChange
}: DeskEditorProps): ReactElement {
  const areaRef = useRef<HTMLDivElement>(null)
  const originRef = useRef<HTMLDivElement>(null)
  // The cell whose tile menu is open.
  const [menu, setMenu] = useState<{ cell: Cell; anchor: HTMLElement }>()
  const openMenu = useCallback(
    (cell: Cell, anchor: HTMLElement) => setMenu({ cell, anchor }),
    []
  )
  const closeMenu = useCallback(() => setMenu(undefined), [])
  const { drag, ghostRef, startDrag, confirmDrop, cancelDrop } = useTileDrag({
    layout,
    onChange,
    areaRef,
    originRef,
    onTileClick: openMenu
  })

  // Stable, so the memoized cells and drawer do not render again on every move.
  const startGridDrag = useCallback(
    (tile: DeskTile, event: PointerEvent<HTMLElement>) =>
      startDrag(
        {
          kind: 'grid',
          preset: tile.preset,
          from: { column: tile.column, row: tile.row }
        },
        event
      ),
    [startDrag]
  )
  const startDrawerDrag = useCallback(
    (preset: TilePresetName, event: PointerEvent<HTMLElement>) =>
      startDrag({ kind: 'drawer', preset }, event),
    [startDrag]
  )

  // The column or row whose header menu is open, and one waiting for a confirmed delete.
  const [headerMenu, setHeaderMenu] = useState<
    DeskLine & { anchor: HTMLElement }
  >()
  const [deleting, setDeleting] = useState<DeskLine & { tiles: number }>()
  const closeHeaderMenu = useCallback(() => setHeaderMenu(undefined), [])

  const deleteLine = (line: DeskLine) => {
    setDeleting(undefined)
    // The open tile menu may belong to a cell that is gone.
    setMenu(undefined)
    onChange(
      line.axis === 'column'
        ? removeColumn(layout, line.index)
        : removeRow(layout, line.index),
      { axis: line.axis, index: line.index }
    )
  }

  // Opened from the keyboard, it does not close the tile menu by a press outside it.
  const openHeaderMenu = (line: DeskLine, anchor: HTMLElement) => {
    setMenu(undefined)
    setHeaderMenu({ ...line, anchor })
  }

  // A line with tiles is deleted only after the user confirms it.
  const requestDelete = (line: DeskLine) => {
    setHeaderMenu(undefined)
    const tiles =
      line.axis === 'column'
        ? tilesInColumn(layout, line.index)
        : tilesInRow(layout, line.index)
    if (tiles > 0) {
      setDeleting({ ...line, tiles })
    } else {
      deleteLine(line)
    }
  }

  const replaced = drag?.pending?.replaced
  const dragged =
    drag?.source.kind === 'grid' ? tileAt(layout, drag.source.from) : undefined

  return (
    <div className={styles.editor}>
      <div ref={areaRef} className={styles.area}>
        <DeskGrid
          layout={layout}
          originRef={originRef}
          target={drag?.target ?? undefined}
          lifted={drag?.source.kind === 'grid' ? drag.source.from : undefined}
          onTilePointerDown={startGridDrag}
          onEmptyCellClick={openMenu}
          onAddColumn={() => onChange(addColumn(layout))}
          onAddRow={() => onChange(addRow(layout))}
          onColumnHeaderClick={(index, anchor) =>
            openHeaderMenu({ axis: 'column', index }, anchor)
          }
          onRowHeaderClick={(index, anchor) =>
            openHeaderMenu({ axis: 'row', index }, anchor)
          }
        />
      </div>
      <TileDrawer
        open={tilesOpen}
        onOpen={onTilesOpen}
        onTilePointerDown={startDrawerDrag}
      />
      {drag && (
        <div
          ref={ghostRef}
          className={clsx(styles.ghost, drag.returning && styles.returning)}
          // The transform is set by the hook, not here.
          style={{
            // Only for the way back: while dragging it would trail the pointer.
            transitionDuration: drag.returning ? `${RETURN_MS}ms` : undefined
          }}
        >
          <Tile
            layers={tileLayers(dragged ?? drag.source)}
            symbol={dragged?.symbol}
          />
        </div>
      )}
      {menu && !drag && (
        <TileMenu
          key={`${menu.cell.column},${menu.cell.row}`}
          anchor={menu.anchor}
          cell={menu.cell}
          tile={tileAt(layout, menu.cell)}
          onBackgroundSelect={background =>
            onChange(setBackground(layout, menu.cell, background))
          }
          onSymbolChange={symbol =>
            onChange(setSymbol(layout, menu.cell, symbol))
          }
          onClose={closeMenu}
        />
      )}
      {headerMenu && !drag && (
        <HeaderMenu
          key={`${headerMenu.axis}-${headerMenu.index}`}
          anchor={headerMenu.anchor}
          name={lineName(headerMenu)}
          canDelete={
            headerMenu.axis === 'column'
              ? isValidDeskColumns(layout.columns - 1)
              : isValidDeskRows(layout.rows - 1)
          }
          onDelete={() => requestDelete(headerMenu)}
          onClose={closeHeaderMenu}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${lineName(deleting)}?`}
          message={deleteMessage(deleting, deleting.tiles)}
          confirmLabel="Delete"
          onConfirm={() => deleteLine(deleting)}
          onCancel={() => setDeleting(undefined)}
        />
      )}
      {replaced && (
        <ConfirmDialog
          title="Replace the tile?"
          message={`The tile in cell ${columnLabel(replaced.column)}${replaced.row + 1} will be replaced.`}
          confirmLabel="Replace"
          onConfirm={confirmDrop}
          onCancel={cancelDrop}
        />
      )}
    </div>
  )
}
