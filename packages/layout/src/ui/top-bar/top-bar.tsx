import type { ReactElement, ReactNode } from 'react'
import styles from './top-bar.module.css'

type TopBarProps = {
  title: string
  menu?: ReactNode
  notice?: string
  actions?: ReactNode
}

export function TopBar({
  title,
  menu,
  notice,
  actions
}: TopBarProps): ReactElement {
  return (
    <header className={styles.bar}>
      <div className={styles.start}>
        <span className={styles.title}>{title}</span>
        {menu}
      </div>
      <div className={styles.end}>
        {notice && (
          <span className={styles.notice} role="status">
            {notice}
          </span>
        )}
        {actions}
      </div>
    </header>
  )
}
