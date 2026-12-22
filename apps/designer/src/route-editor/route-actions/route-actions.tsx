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
  onStart: (kind: RouteKind) => void
  onStop: () => void
}

// Top bar buttons: Add route and Add shunting route; the one being recorded turns into Stop recording.
export function RouteActions({
  recordingKind,
  onStart,
  onStop
}: RouteActionsProps): ReactElement {
  return (
    <>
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
    </>
  )
}
