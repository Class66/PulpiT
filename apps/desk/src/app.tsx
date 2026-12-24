import { useEffect, useState, type ReactElement } from 'react'
import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { DeskWithRoutesResult } from '@pulpit/layout/desk-routes/desk-with-routes.ts'
import { createSrk, type Srk } from '@pulpit/layout/srk/srk-engine.ts'
import { buildSrkTopology } from '@pulpit/layout/srk/srk-topology.ts'
import { Alert } from '@pulpit/layout/ui/alert/alert.tsx'
import { ErrorList } from '@pulpit/layout/ui/error-list/error-list.tsx'
import styles from './app.module.css'
import { ControlDesk } from './control-desk/control-desk.tsx'
import { DeskPage } from './desk-page/desk-page.tsx'

type AppProps = {
  loadServerDesk: () => Promise<DeskWithRoutesResult>
}

type DeskState =
  | { kind: 'loading' }
  | { kind: 'shown'; layout: DeskLayout; srk: Srk }
  | { kind: 'server-errors'; errors: readonly string[] }

export function App({ loadServerDesk }: AppProps): ReactElement {
  const [desk, setDesk] = useState<DeskState>({ kind: 'loading' })

  // The desk comes from the server's layout file, with its routes; the SRK module operates it.
  useEffect(() => {
    let isCurrent = true
    void loadServerDesk().then(result => {
      if (!isCurrent) {
        return
      }
      setDesk(
        result.ok
          ? {
              kind: 'shown',
              layout: result.layout,
              srk: createSrk(buildSrkTopology(result.layout, result.routes))
            }
          : { kind: 'server-errors', errors: result.errors }
      )
    })
    return () => {
      isCurrent = false
    }
  }, [loadServerDesk])

  if (desk.kind === 'shown') {
    return <ControlDesk layout={desk.layout} srk={desk.srk} />
  }
  return (
    <DeskPage>
      {desk.kind === 'server-errors' ? (
        <div className={styles.message}>
          <Alert title="The desk could not be loaded from the server">
            <ErrorList errors={desk.errors} />
          </Alert>
        </div>
      ) : (
        <p className={styles.message}>Loading the desk…</p>
      )}
    </DeskPage>
  )
}
