import type { ReactElement, ReactNode } from 'react'
import {
  DropdownMenu,
  type MenuItem
} from '@pulpit/layout/ui/dropdown-menu/dropdown-menu.tsx'
import styles from './top-bar.module.css'

type TopBarProps = {
  items: readonly MenuItem[]
  notice?: string
  actions?: ReactNode
}

export function TopBar({ items, notice, actions }: TopBarProps): ReactElement {
  return (
    <header className={styles.bar}>
      <div className={styles.start}>
        <span className={styles.title}>PulpiT Designer</span>
        <DropdownMenu label="Options" items={items} />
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
