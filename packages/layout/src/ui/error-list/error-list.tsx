import type { ReactElement } from 'react'
import styles from './error-list.module.css'

type ErrorListProps = {
  errors: readonly string[]
}

// Messages for the user, e.g. why a file could not be loaded. Long lists scroll.
export function ErrorList({ errors }: ErrorListProps): ReactElement {
  return (
    <ul className={styles.list}>
      {errors.map(error => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  )
}
