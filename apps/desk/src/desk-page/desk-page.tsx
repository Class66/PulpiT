import type { ReactElement, ReactNode } from 'react'
import { TopBar } from '@pulpit/layout/ui/top-bar/top-bar.tsx'
import styles from './desk-page.module.css'

type DeskPageProps = {
  children: ReactNode
}

// The page of the desk app: the top bar over the area where the desk scrolls.
export function DeskPage({ children }: DeskPageProps): ReactElement {
  return (
    <div className={styles.page}>
      <TopBar title="PulpiT Desk" />
      <main className={styles.main}>{children}</main>
    </div>
  )
}
