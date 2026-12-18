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
  setBackground,
  setSymbol,
  tileAt,
  tileLayers,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Tile } from '@pulpit/layout/tile/tile.tsx'
import { ConfirmDialog } from '@pulpit/layout/ui/confirm-dialog/confirm-dialog.tsx'
import { TileMenu } from '../tile-menu/tile-menu.tsx'
import styles from './desk-editor.module.css'
import { TileDrawer } from '../tile-drawer/tile-drawer.tsx'
import { RETURN_MS, useTileDrag } from '../drag-drop/use-tile-drag.ts'

type DeskEditorProps = {
  layout: DeskLayout
  tilesOpen: boolean
  onChange: (layout: DeskLayout) => void
}

export function DeskEditor({
  layout,
  tilesOpen,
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
        />
      </div>
      <TileDrawer open={tilesOpen} onTilePointerDown={startDrawerDrag} />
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
