import type { ReactElement } from 'react'
import styles from './recording-indicator.module.css'

type RecordingIndicatorProps = {
  // Read out by screen readers; the dot itself is only decoration.
  label?: string
}

// A red dot that shows something is being recorded.
export function RecordingIndicator({
  label = 'Recording'
}: RecordingIndicatorProps): ReactElement {
  return (
    <span className={styles.indicator} role="status">
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </span>
  )
}
