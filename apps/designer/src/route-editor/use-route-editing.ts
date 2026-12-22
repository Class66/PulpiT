import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { GridTileState } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import {
  cellKey,
  tileLayers,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  addRoute,
  emptyRoutes,
  type DeskRoutes,
  type RouteKind
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routeTileInfo } from '@pulpit/layout/desk-routes/route-recording.ts'
import { positionOf, useTurnouts } from '@pulpit/layout/tile/use-turnouts.ts'
import { recordingTileStates } from './desk-tile-states.ts'
import { useRouteRecorder } from './use-route-recorder.ts'

export type RouteEditing = {
  // The kind of the route being recorded; undefined when nothing is.
  kind: RouteKind | undefined
  isRecording: boolean
  // The name dialog is open.
  isNaming: boolean
  routes: DeskRoutes
  hasStartSignal: boolean
  // What the desk shows while recording. Only the tiles of the route and the turnouts have an entry.
  tileStates: ReadonlyMap<string, GridTileState> | undefined
  notice: string | undefined
  start: (kind: RouteKind) => void
  // The button was pressed: opens the name dialog, or ends a recording of no tiles.
  stop: () => void
  save: (name: string) => void
  // Drops the route and puts the desk back in its default state.
  discard: () => void
  // Back from the name dialog to recording.
  cancelNaming: () => void
  // A new desk makes the recorded routes meaningless.
  clearRoutes: () => void
  onTileClick: (tile: DeskTile) => void
  onTileButtonPress: (tile: DeskTile) => void
}

// Recording routes on the desk. Routes are kept in memory only (stored in a later stage).
export function useRouteEditing(layout: DeskLayout | undefined): RouteEditing {
  const recorder = useRouteRecorder(layout)
  const turnouts = useTurnouts()
  const [routes, setRoutes] = useState<DeskRoutes>(emptyRoutes)
  const [isNaming, setIsNaming] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string>()
  const isRecording = recorder.kind !== undefined

  // The handlers read the turnouts through a ref, so they keep their identity and the cells are not redrawn.
  const positionsRef = useRef(turnouts.positions)
  useEffect(() => {
    positionsRef.current = turnouts.positions
  })

  const tileStates = useMemo(
    () =>
      isRecording && layout
        ? recordingTileStates(layout, recorder.tiles, turnouts.positions)
        : undefined,
    [isRecording, layout, recorder.tiles, turnouts.positions]
  )

  const { click } = recorder
  // A turnout stores the route it is set to; while its points move the click is ignored.
  const onTileClick = useCallback(
    (tile: DeskTile) => {
      const info = routeTileInfo(tileLayers(tile))
      if (!info.isTurnout) {
        click(tile)
        return
      }
      const { pressed, moving } = positionOf(
        positionsRef.current,
        cellKey(tile)
      )
      if (!moving) {
        click(tile, pressed ? 'diagonal' : info.axis)
      }
    },
    [click]
  )

  const { press } = turnouts
  const onTileButtonPress = useCallback(
    (tile: DeskTile) => press(cellKey(tile)),
    [press]
  )

  // The desk goes back to its default state: routes off, turnouts straight.
  const discard = () => {
    recorder.stop()
    turnouts.reset()
    setIsNaming(false)
  }

  const start = (kind: RouteKind) => {
    setSavedNotice(undefined)
    recorder.start(kind)
  }

  const stop = () => {
    if (recorder.tiles.length === 0) {
      discard()
    } else {
      setIsNaming(true)
    }
  }

  const save = (name: string) => {
    const { kind, tiles } = recorder
    if (kind) {
      setRoutes(current => addRoute(current, { name, kind, tiles }))
      setSavedNotice(`Route "${name}" recorded`)
    }
    discard()
  }

  return {
    kind: recorder.kind,
    isRecording,
    isNaming,
    routes,
    hasStartSignal: recorder.hasStartSignal,
    tileStates,
    notice: recorder.notice ?? savedNotice,
    start,
    stop,
    save,
    discard,
    cancelNaming: () => setIsNaming(false),
    clearRoutes: () => {
      setRoutes(emptyRoutes())
      setSavedNotice(undefined)
    },
    onTileClick,
    onTileButtonPress
  }
}
