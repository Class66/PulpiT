import type { ReactElement } from 'react'
import type { RouteKind } from '@pulpit/layout/desk-routes/desk-routes.ts'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { RecordingIndicator } from '@pulpit/layout/ui/recording-indicator/recording-indicator.tsx'
import styles from './route-actions.module.css'

const ADD_BUTTONS: readonly { kind: RouteKind; label: string }[] = [
  { kind: 'train', label: 'Add route' },
  { kind: 'shunting', label: 'Add shunting route' }
]

type RouteActionsProps = {
  // The kind being recorded; undefined when nothing is.
  recordingKind: RouteKind | undefined
  // A recorded route is on show on the desk.
  isShowingRoute: boolean
  hasRoutes: boolean
  onStart: (kind: RouteKind) => void
  onStop: () => void
  onAllRoutes: () => void
  onHideRoute: () => void
}

// Top bar buttons: Add route and Add shunting route (the one being recorded turns into Stop recording),
// All routes, and Hide route while a route is on show.
export function RouteActions({
  recordingKind,
  isShowingRoute,
  hasRoutes,
  onStart,
  onStop,
  onAllRoutes,
  onHideRoute
}: RouteActionsProps): ReactElement {
  return (
    <>
      {isShowingRoute && (
        <Button size="small" onClick={onHideRoute}>
          Hide route
        </Button>
      )}
      {ADD_BUTTONS.map(({ kind, label }) =>
        recordingKind === kind ? (
          <div key={kind} className={styles.recording}>
            <RecordingIndicator />
            <Button size="small" variant="danger" onClick={onStop}>
              Stop recording
            </Button>
          </div>
        ) : (
          <Button
            key={kind}
            size="small"
            disabled={recordingKind !== undefined}
            onClick={() => onStart(kind)}
          >
            {label}
          </Button>
        )
      )}
      <Button
        size="small"
        disabled={recordingKind !== undefined || !hasRoutes}
        onClick={onAllRoutes}
      >
        All routes
      </Button>
    </>
  )
}
