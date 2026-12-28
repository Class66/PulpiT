import { useEffect, useState, type ReactElement } from 'react'
import { DeskGrid } from '@pulpit/layout/desk-grid/desk-grid.tsx'
import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { ErrorDialog } from '@pulpit/layout/ui/error-dialog/error-dialog.tsx'
import { DeskPage } from '../desk-page/desk-page.tsx'
import { connectRouteLog } from '../route-log.ts'
import { connectSemafor } from '../semafor.ts'
import type { Srk } from '../srk/srk-engine.ts'
import { useSrk } from '../srk/use-srk.ts'
import { useTurnouts } from '../turnouts/use-turnouts.ts'

type ControlDeskProps = {
  layout: DeskLayout
  srk: Srk
}

const DISCONNECTED_NOTICE =
  'No connection to the server: real turnouts are not thrown'

// The desk operated through the SRK module. What cannot be operated is listed once, after loading.
export function ControlDesk({ layout, srk }: ControlDeskProps): ReactElement {
  const { tileStates, notice, press, canSetTurnouts } = useSrk(srk)
  // The real turnouts follow the desk ones.
  const turnouts = useTurnouts(srk)
  const problems = [...srk.topology.problems, ...turnouts.problems]
  // The turnout problems come later: the dialog shows again when the list grows.
  const [dismissedCount, setDismissedCount] = useState(0)

  // The real signals (SemafoR program on the LAN) follow what the desk shows.
  useEffect(() => connectSemafor(srk), [srk])

  // The console shows which route has just locked or been released.
  useEffect(() => connectRouteLog(srk), [srk])

  return (
    <DeskPage
      menu={
        turnouts.setDefaults && (
          <Button
            size="small"
            disabled={turnouts.isDisconnected || !canSetTurnouts}
            onClick={turnouts.setDefaults}
          >
            Set default turnouts
          </Button>
        )
      }
      notice={
        notice ?? (turnouts.isDisconnected ? DISCONNECTED_NOTICE : undefined)
      }
    >
      <DeskGrid
        layout={layout}
        showHeaders
        showsMainSignalSymbols={false}
        tileStates={tileStates}
        onTileButtonPress={press}
      />
      {problems.length > dismissedCount && (
        <ErrorDialog
          title="Some desk elements cannot be operated"
          errors={problems}
          onClose={() => setDismissedCount(problems.length)}
        />
      )}
    </DeskPage>
  )
}
