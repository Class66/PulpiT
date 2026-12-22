import type { ReactElement } from 'react'
import {
  DeskGrid,
  type GridTileState
} from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type {
  DeskLayout,
  DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import styles from './route-desk.module.css'

type RouteDeskProps = {
  layout: DeskLayout
  tileStates: ReadonlyMap<string, GridTileState> | undefined
  // Without the handlers the tiles cannot be clicked: the desk only shows a route.
  onTileClick?: (tile: DeskTile) => void
  onTileButtonPress?: (tile: DeskTile) => void
}

// The desk while a route is recorded or shown: no tile can be added, moved or changed, no menu, no drawer.
export function RouteDesk({
  layout,
  tileStates,
  onTileClick,
  onTileButtonPress
}: RouteDeskProps): ReactElement {
  return (
    <div className={styles.area}>
      <DeskGrid
        layout={layout}
        tileStates={tileStates}
        onTileClick={onTileClick}
        onTileButtonPress={onTileButtonPress}
      />
    </div>
  )
}
