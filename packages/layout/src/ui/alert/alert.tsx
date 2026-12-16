import type { ReactElement, ReactNode } from 'react'
import styles from './alert.module.css'

type AlertProps = {
  title: string
  children?: ReactNode
}

// A warning shown in the page, e.g. why saved data could not be used.
export function Alert({ title, children }: AlertProps): ReactElement {
  return (
    <div className={styles.alert} role="alert">
      <p className={styles.title}>{title}</p>
      {children}
    </div>
  )
}
