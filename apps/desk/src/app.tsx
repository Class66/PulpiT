import { useEffect, useState, type ReactElement } from 'react'
import { DeskGrid } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type {
  DeskLayout,
  ParseResult
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { Alert } from '@pulpit/layout/ui/alert/alert.tsx'
import { ErrorList } from '@pulpit/layout/ui/error-list/error-list.tsx'
import { TopBar } from '@pulpit/layout/ui/top-bar/top-bar.tsx'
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

  // The desk comes from the server's layout file.
  useEffect(() => {
    let isCurrent = true
    void loadServerDesk().then(result => {
      if (!isCurrent) {
        return
      }
      setDesk(
        result.ok
          ? { kind: 'shown', layout: result.layout }
          : { kind: 'server-errors', errors: result.errors }
      )
    })
    return () => {
      isCurrent = false
    }
  }, [loadServerDesk])

  let content: ReactElement
  if (desk.kind === 'shown') {
    content = (
      <DeskGrid
        layout={desk.layout}
        showHeaders
        showsMainSignalSymbols={false}
      />
    )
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
      <TopBar title="PulpiT Desk" />
      <main className={styles.main}>{content}</main>
    </div>
  )
}
