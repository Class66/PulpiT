import type { ReactElement } from 'react'
import {
  DropdownMenu,
  type MenuItem
} from '@pulpit/layout/ui/dropdown-menu/dropdown-menu.tsx'
import styles from './top-bar.module.css'

type TopBarProps = {
  items: readonly MenuItem[]
  notice?: string
}

export function TopBar({ items, notice }: TopBarProps): ReactElement {
  return (
    <header className={styles.bar}>
      <span className={styles.title}>PulpiT Designer</span>
      <DropdownMenu label="Options" items={items} />
      {notice && (
        <span className={styles.notice} role="status">
          {notice}
        </span>
      )}
    </header>
  )
}
