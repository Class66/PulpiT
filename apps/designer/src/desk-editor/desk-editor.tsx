import clsx from 'clsx'
import {
  useCallback,
  useRef,
  type PointerEvent,
  type ReactElement
} from 'react'
import { DeskGrid } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type {
  DeskLayout,
  DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  tilePresets,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Tile } from '@pulpit/layout/tile/tile.tsx'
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
  const { drag, ghostRef, startDrag } = useTileDrag({
    layout,
    onChange,
    areaRef,
    originRef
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

  return (
    <div className={styles.editor}>
      <div ref={areaRef} className={styles.area}>
        <DeskGrid
          layout={layout}
          originRef={originRef}
          target={drag?.target ?? undefined}
          lifted={drag?.source.kind === 'grid' ? drag.source.from : undefined}
          onTilePointerDown={startGridDrag}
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
          <Tile layers={tilePresets[drag.source.preset]} />
        </div>
      )}
    </div>
  )
}
