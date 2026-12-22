import { useRef, useState, type ReactElement } from 'react'
import {
  DESK_FILE_ACCEPT,
  DESK_FILE_NAME,
  deskFromFile,
  deskToText
} from '@pulpit/layout/desk-layout/desk-file.ts'
import {
  createDesk,
  type DeskLayout
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { checkDeskRules } from '@pulpit/layout/desk-layout/desk-rules.ts'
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
import { RouteActions } from './route-editor/route-actions.tsx'
import { RouteDesk } from './route-editor/route-desk.tsx'
import { RouteNameDialog } from './route-editor/route-name-dialog.tsx'
import { useRouteEditing } from './route-editor/use-route-editing.ts'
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

export function App({ storage, download }: AppProps): ReactElement {
  const [stored] = useState(() => loadDesk(storage))
  const [desk, setDesk] = useState<DeskLayout | undefined>(
    stored?.ok ? stored.layout : undefined
  )
  const [dialog, setDialog] = useState<Dialog>()
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [tilesOpen, setTilesOpen] = useState(true)
  const [autosaveFailed, setAutosaveFailed] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const routeEditing = useRouteEditing(desk)
  const { isRecording } = routeEditing

  // Every change of the desk goes through here, so each one is saved at once.
  const showDesk = (next: DeskLayout) => {
    setDesk(next)
    setAutosaveFailed(!saveDesk(storage, next))
    setGalleryOpen(false)
  }

  const pickFile = () => fileInputRef.current?.click()

  // A new desk makes the recorded routes meaningless.
  const showNewDesk = (next: DeskLayout) => {
    routeEditing.clearRoutes()
    showDesk(next)
  }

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
    const result = await deskFromFile(file)
    if (result.ok) {
      showNewDesk(result.layout)
    } else {
      setDialog({ kind: 'load-errors', errors: result.errors })
    }
  }

  const saveFile = (layout: DeskLayout) =>
    download(DESK_FILE_NAME, deskToText(layout))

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
  } else if (desk) {
    content = (
      <DeskEditor layout={desk} tilesOpen={tilesOpen} onChange={showDesk} />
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
          autosaveFailed
            ? 'Autosave failed: this browser did not store the desk'
            : routeEditing.notice
        }
        actions={
          desk &&
          !galleryOpen && (
            <>
              <RouteActions
                recordingKind={routeEditing.kind}
                onStart={routeEditing.start}
                onStop={routeEditing.stop}
              />
              {!isRecording && (
                <Button
                  size="small"
                  aria-expanded={tilesOpen}
                  onClick={() => setTilesOpen(current => !current)}
                >
                  {tilesOpen ? 'Hide tiles' : 'Tiles'}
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
            showNewDesk(createDesk(columns, rows, fill))
          }}
        />
      )}
      {routeEditing.isNaming && (
        <RouteNameDialog
          routes={routeEditing.routes}
          hasStartSignal={routeEditing.hasStartSignal}
          onSave={routeEditing.save}
          onDiscard={routeEditing.discard}
          onCancel={routeEditing.cancelNaming}
        />
      )}
      {dialog?.kind === 'confirm' && (
        <ConfirmDialog
          title="Replace the desk?"
          message="The current desk will be replaced. Use Save desk first to keep it."
          confirmLabel="Replace"
          onConfirm={() => confirmReplace(dialog.then)}
          onCancel={closeDialog}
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
