import { useEffect, useRef, useState, type ReactElement } from 'react'
import { DeskGrid } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import {
  DESK_FILE_ACCEPT,
  deskFromFile
} from '@pulpit/layout/desk-layout/desk-file.ts'
import type {
  DeskLayout,
  ParseResult
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { Alert } from '@pulpit/layout/ui/alert/alert.tsx'
import { ErrorDialog } from '@pulpit/layout/ui/error-dialog/error-dialog.tsx'
import { ErrorList } from '@pulpit/layout/ui/error-list/error-list.tsx'
import { FileInput } from '@pulpit/layout/ui/file-input/file-input.tsx'
import { TopBar, TopBarButton } from '@pulpit/layout/ui/top-bar/top-bar.tsx'
import styles from './app.module.css'

type AppProps = {
  loadServerDesk: () => Promise<ParseResult>
}

type DeskState =
  | { kind: 'loading' }
  | { kind: 'shown'; layout: DeskLayout }
  | { kind: 'server-errors'; errors: readonly string[] }

export function App({ loadServerDesk }: AppProps): ReactElement {
  const [desk, setDesk] = useState<DeskState>({ kind: 'loading' })
  const [fileErrors, setFileErrors] = useState<readonly string[]>()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // The server's desk is shown at start, unless a file was loaded meanwhile.
  useEffect(() => {
    let isCurrent = true
    void loadServerDesk().then(result => {
      if (!isCurrent) {
        return
      }
      setDesk(current => {
        if (current.kind !== 'loading') {
          return current
        }
        return result.ok
          ? { kind: 'shown', layout: result.layout }
          : { kind: 'server-errors', errors: result.errors }
      })
    })
    return () => {
      isCurrent = false
    }
  }, [loadServerDesk])

  const loadFile = async (file: File) => {
    const result = await deskFromFile(file)
    if (result.ok) {
      setDesk({ kind: 'shown', layout: result.layout })
    } else {
      setFileErrors(result.errors)
    }
  }

  const closeDialog = () => setFileErrors(undefined)

  let content: ReactElement
  if (desk.kind === 'shown') {
    content = <DeskGrid layout={desk.layout} showHeaders />
  } else if (desk.kind === 'server-errors') {
    content = (
      <div className={styles.message}>
        <Alert title="The desk could not be loaded from the server">
          <ErrorList errors={desk.errors} />
        </Alert>
      </div>
    )
  } else {
    content = <p className={styles.message}>Loading the desk…</p>
  }

  return (
    <div className={styles.app}>
      <TopBar
        title="PulpiT Desk"
        menu={
          <TopBarButton onClick={() => fileInputRef.current?.click()}>
            Load desk
          </TopBarButton>
        }
      />
      <main className={styles.main}>{content}</main>
      <FileInput
        ref={fileInputRef}
        accept={DESK_FILE_ACCEPT}
        onFile={file => void loadFile(file)}
      />
      {fileErrors && (
        <ErrorDialog
          title="The desk could not be loaded"
          errors={fileErrors}
          onClose={closeDialog}
        />
      )}
    </div>
  )
}
