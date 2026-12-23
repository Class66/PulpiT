import { useCallback, useRef, useState, type ReactElement } from 'react'
import {
  DESK_FILE_ACCEPT,
  DESK_FILE_NAME
} from '@pulpit/layout/desk-layout/desk-file.ts'
import {
  createDesk,
  type DeskLayout
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { checkDeskRules } from '@pulpit/layout/desk-layout/desk-rules.ts'
import {
  emptyRoutes,
  type DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  deskWithRoutesFromFile,
  deskWithRoutesToText
} from '@pulpit/layout/desk-routes/desk-with-routes.ts'
import {
  routesAfterDeskChange,
  type DeskLine
} from '@pulpit/layout/desk-routes/routes-after-desk-change.ts'
import { TileGallery } from '@pulpit/layout/tile-gallery/tile-gallery.tsx'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { ConfirmDialog } from '@pulpit/layout/ui/confirm-dialog/confirm-dialog.tsx'
import { Dialog, DialogActions } from '@pulpit/layout/ui/dialog/dialog.tsx'
import {
  DropdownMenu,
  type MenuItem
} from '@pulpit/layout/ui/dropdown-menu/dropdown-menu.tsx'
import { ErrorDialog } from '@pulpit/layout/ui/error-dialog/error-dialog.tsx'
import { ErrorList } from '@pulpit/layout/ui/error-list/error-list.tsx'
import { FileInput } from '@pulpit/layout/ui/file-input/file-input.tsx'
import { TopBar } from '@pulpit/layout/ui/top-bar/top-bar.tsx'
import styles from './app.module.css'
import { DeskEditor } from './desk-editor/desk-editor.tsx'
import {
  loadDesk,
  saveDesk,
  type DeskStorage
} from './desk-file/desk-storage.ts'
import { NewDeskModal } from './new-desk-modal/new-desk-modal.tsx'
import { AllRoutesDialog } from './route-editor/all-routes-dialog/all-routes-dialog.tsx'
import { RouteActions } from './route-editor/route-actions/route-actions.tsx'
import { RouteDesk } from './route-editor/route-desk/route-desk.tsx'
import { RouteNameDialog } from './route-editor/route-name-dialog/route-name-dialog.tsx'
import { useRouteEditing } from './route-editor/use-route-editing.ts'
import { useRoutePreview } from './route-editor/use-route-preview.ts'
import { loadRoutes, saveRoutes } from './route-storage/routes-storage.ts'
import { StartScreen } from './start-screen/start-screen.tsx'

type AppProps = {
  storage: DeskStorage
  download: (fileName: string, text: string) => void
}

type Dialog =
  | { kind: 'new-desk' }
  | { kind: 'confirm'; then: 'new-desk' | 'load-desk' }
  | { kind: 'load-errors'; errors: readonly string[] }
  | { kind: 'rule-errors'; errors: readonly string[] }
  | { kind: 'stored-routes-errors'; errors: readonly string[] }
  | { kind: 'all-routes' }
  // A desk change that breaks routes, waiting for the user to accept deleting them.
  | {
      kind: 'routes-break'
      broken: readonly string[]
      // Taking out a column or row that holds route tiles deletes every route of the desk.
      isEveryRouteDropped: boolean
      next: DeskLayout
      routes: DeskRoutes
    }

function breakMessage(
  broken: readonly string[],
  isEveryRouteDropped: boolean
): string {
  const names = broken.map(name => `"${name}"`).join(', ')
  if (isEveryRouteDropped) {
    return `This column or row holds tiles of recorded routes. Removing it deletes all the routes of this desk: ${names}.`
  }
  const noun = broken.length === 1 ? 'route' : 'routes'
  return `This change breaks the ${noun} ${names}, which will be deleted.`
}

export function App({ storage, download }: AppProps): ReactElement {
  const [stored] = useState(() => loadDesk(storage))
  const [desk, setDesk] = useState<DeskLayout | undefined>(
    stored?.ok ? stored.layout : undefined
  )
  // Routes are checked against the stored desk; unreadable ones stay stored until new routes replace them.
  const [storedRoutes] = useState(() =>
    stored?.ok ? loadRoutes(storage, stored.layout) : undefined
  )
  const [routes, setRoutes] = useState<DeskRoutes>(
    storedRoutes?.ok ? storedRoutes.routes : emptyRoutes
  )
  const [dialog, setDialog] = useState<Dialog | undefined>(() =>
    storedRoutes && !storedRoutes.ok
      ? { kind: 'stored-routes-errors', errors: storedRoutes.errors }
      : undefined
  )
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [tilesOpen, setTilesOpen] = useState(true)
  const openTiles = useCallback(() => setTilesOpen(true), [])
  // The desk and the routes are saved separately: a good save of one must not hide the failure of the other.
  const [isDeskSaveFailed, setIsDeskSaveFailed] = useState(false)
  const [isRoutesSaveFailed, setIsRoutesSaveFailed] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Every change of the routes goes through here (or applyDesk), so each one is saved at once.
  const showRoutes = (next: DeskRoutes) => {
    setRoutes(next)
    setIsRoutesSaveFailed(!saveRoutes(storage, next))
  }

  const routeEditing = useRouteEditing(desk, routes, showRoutes)
  const routePreview = useRoutePreview(desk, routes)
  const { isRecording } = routeEditing
  const isShowingRoute = routePreview.name !== undefined
  // Recording shows the desk without the drawer; tilesOpen is kept for after it.
  const isTileDrawerShown = tilesOpen && !isRecording
  // The shown route wins over `Route "name" recorded`, which lasts until the next recording.
  const routeNotice = isShowingRoute
    ? `Route: ${routePreview.name}`
    : routeEditing.notice

  // Every change of the desk ends here with the routes that go with it, so each one is saved at once.
  const applyDesk = (next: DeskLayout, nextRoutes: DeskRoutes) => {
    setDesk(next)
    setRoutes(nextRoutes)
    routePreview.hide()
    setIsDeskSaveFailed(!saveDesk(storage, next))
    if (nextRoutes !== routes) {
      setIsRoutesSaveFailed(!saveRoutes(storage, nextRoutes))
    }
    setGalleryOpen(false)
  }

  // An edit that breaks routes is applied only after the user agrees to delete them.
  const requestDeskChange = (next: DeskLayout, removed?: DeskLine) => {
    const change = routesAfterDeskChange(routes, next, removed)
    if (change.broken.length === 0) {
      applyDesk(next, change.routes)
    } else {
      setDialog({
        kind: 'routes-break',
        broken: change.broken,
        isEveryRouteDropped: change.isEveryRouteDropped,
        next,
        routes: change.routes
      })
    }
  }

  const pickFile = () => fileInputRef.current?.click()

  const requestNewDesk = () =>
    setDialog(
      desk ? { kind: 'confirm', then: 'new-desk' } : { kind: 'new-desk' }
    )

  const requestLoadDesk = () => {
    if (desk) {
      setDialog({ kind: 'confirm', then: 'load-desk' })
    } else {
      pickFile()
    }
  }

  const confirmReplace = (then: 'new-desk' | 'load-desk') => {
    if (then === 'new-desk') {
      setDialog({ kind: 'new-desk' })
      return
    }
    setDialog(undefined)
    pickFile()
  }

  const loadFile = async (file: File) => {
    const result = await deskWithRoutesFromFile(file)
    if (result.ok) {
      applyDesk(result.layout, result.routes)
    } else {
      setDialog({ kind: 'load-errors', errors: result.errors })
    }
  }

  // The routes recorded on the desk go into the same file.
  const saveFile = (layout: DeskLayout) =>
    download(DESK_FILE_NAME, deskWithRoutesToText(layout, routes))

  // A desk that breaks the layout rules can still be saved, after a warning.
  const requestSaveDesk = (layout: DeskLayout) => {
    const errors = checkDeskRules(layout)
    if (errors.length === 0) {
      saveFile(layout)
    } else {
      setDialog({ kind: 'rule-errors', errors })
    }
  }

  const menuItems: MenuItem[] = [
    { label: 'New desk', onSelect: requestNewDesk, disabled: isRecording },
    {
      label: 'Save desk',
      onSelect: () => desk && requestSaveDesk(desk),
      disabled: !desk
    },
    { label: 'Load desk', onSelect: requestLoadDesk, disabled: isRecording },
    {
      label: galleryOpen ? 'Close tile gallery' : 'Tile gallery',
      separatorBefore: true,
      disabled: isRecording,
      onSelect: () => setGalleryOpen(open => !open)
    }
  ]

  const closeDialog = () => setDialog(undefined)

  let content: ReactElement
  if (galleryOpen) {
    content = (
      <div className={styles.gallery}>
        <TileGallery />
      </div>
    )
  } else if (desk && isRecording) {
    content = (
      <RouteDesk
        layout={desk}
        tileStates={routeEditing.tileStates}
        onTileClick={routeEditing.onTileClick}
        onTileButtonPress={routeEditing.onTileButtonPress}
      />
    )
  } else if (desk && isShowingRoute) {
    content = <RouteDesk layout={desk} tileStates={routePreview.tileStates} />
  } else if (desk) {
    content = (
      <DeskEditor
        layout={desk}
        tilesOpen={tilesOpen}
        onTilesOpen={openTiles}
        onChange={requestDeskChange}
      />
    )
  } else {
    content = (
      <StartScreen
        storedErrors={stored && !stored.ok ? stored.errors : []}
        onNewDesk={requestNewDesk}
        onLoadDesk={requestLoadDesk}
      />
    )
  }

  return (
    <div className={styles.app}>
      <TopBar
        title="PulpiT Designer"
        menu={<DropdownMenu label="Options" items={menuItems} />}
        notice={
          isDeskSaveFailed || isRoutesSaveFailed
            ? 'Autosave failed: this browser did not store the desk or its routes'
            : routeNotice
        }
        actions={
          desk &&
          !galleryOpen && (
            <>
              <RouteActions
                recordingKind={routeEditing.kind}
                isShowingRoute={isShowingRoute}
                hasRoutes={routes.routes.length > 0}
                onStart={kind => {
                  routePreview.hide()
                  routeEditing.start(kind)
                }}
                onStop={routeEditing.stop}
                onAllRoutes={() => {
                  routePreview.hide()
                  setDialog({ kind: 'all-routes' })
                }}
                onHideRoute={routePreview.hide}
              />
              {!isShowingRoute && (
                <Button
                  size="small"
                  disabled={isRecording}
                  aria-expanded={isTileDrawerShown}
                  onClick={() => setTilesOpen(current => !current)}
                >
                  {isTileDrawerShown ? 'Hide tiles' : 'Tiles'}
                </Button>
              )}
            </>
          )
        }
      />
      <main className={styles.main}>{content}</main>
      <FileInput
        ref={fileInputRef}
        accept={DESK_FILE_ACCEPT}
        onFile={file => void loadFile(file)}
      />
      {dialog?.kind === 'new-desk' && (
        <NewDeskModal
          onCancel={closeDialog}
          onSave={(columns, rows, fill) => {
            closeDialog()
            applyDesk(createDesk(columns, rows, fill), emptyRoutes())
          }}
        />
      )}
      {routeEditing.isNaming && (
        <RouteNameDialog
          title="Name the route"
          routes={routes}
          blockedReason={
            routeEditing.hasStartSignal
              ? undefined
              : 'The route does not start at a signal'
          }
          onSave={routeEditing.save}
          onDiscard={routeEditing.discard}
          onCancel={routeEditing.cancelNaming}
        />
      )}
      {dialog?.kind === 'all-routes' && (
        <AllRoutesDialog
          routes={routes}
          onShow={name => {
            closeDialog()
            routePreview.show(name)
          }}
          onRoutesChange={showRoutes}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'confirm' && (
        <ConfirmDialog
          title="Replace the desk?"
          message={
            routes.routes.length > 0
              ? 'The current desk and its routes will be replaced. Use Save desk first to keep them.'
              : 'The current desk will be replaced. Use Save desk first to keep it.'
          }
          confirmLabel="Replace"
          onConfirm={() => confirmReplace(dialog.then)}
          onCancel={closeDialog}
        />
      )}
      {dialog?.kind === 'routes-break' && (
        <ConfirmDialog
          title="Delete routes?"
          message={breakMessage(dialog.broken, dialog.isEveryRouteDropped)}
          confirmLabel="Delete routes"
          onConfirm={() => {
            closeDialog()
            applyDesk(dialog.next, dialog.routes)
          }}
          onCancel={closeDialog}
        />
      )}
      {dialog?.kind === 'stored-routes-errors' && (
        <ErrorDialog
          title="The saved routes could not be read"
          errors={dialog.errors}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'load-errors' && (
        <ErrorDialog
          title="The desk could not be loaded"
          errors={dialog.errors}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'rule-errors' && desk && (
        <Dialog title="The desk breaks the layout rules" onClose={closeDialog}>
          <ErrorList errors={dialog.errors} />
          <DialogActions>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                closeDialog()
                saveFile(desk)
              }}
            >
              Save anyway
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </div>
  )
}
