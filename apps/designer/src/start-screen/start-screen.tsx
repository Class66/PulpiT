import type { ReactElement } from 'react'
import { Alert } from '@pulpit/layout/ui/alert/alert.tsx'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { ErrorList } from '@pulpit/layout/ui/error-list/error-list.tsx'
import styles from './start-screen.module.css'

type StartScreenProps = {
  // Why the desk saved in this browser could not be read; empty when nothing was saved.
  storedErrors: readonly string[]
  onNewDesk: () => void
  onLoadDesk: () => void
}

export function StartScreen({
  storedErrors,
  onNewDesk,
  onLoadDesk
}: StartScreenProps): ReactElement {
  return (
    <section className={styles.start}>
      <p className={styles.intro}>
        Create a new desk or load one from a JSON file.
      </p>
      {storedErrors.length > 0 && (
        <Alert title="The desk saved in this browser could not be read:">
          <ErrorList errors={storedErrors} />
        </Alert>
      )}
      <div className={styles.actions}>
        <Button variant="primary" onClick={onNewDesk}>
          New desk
        </Button>
        <Button onClick={onLoadDesk}>Load from file</Button>
      </div>
    </section>
  )
}
