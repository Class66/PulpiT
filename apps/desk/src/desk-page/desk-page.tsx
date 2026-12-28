import type { ReactElement, ReactNode } from 'react'
import { TopBar } from '@pulpit/layout/ui/top-bar/top-bar.tsx'
import styles from './desk-page.module.css'

type DeskPageProps = {
  // The desk's commands, beside the title.
  menu?: ReactNode
  // Shown in the top bar, e.g. why a press was refused.
  notice?: string
  children: ReactNode
}

// The page of the desk app: the top bar over the area where the desk scrolls.
export function DeskPage({
  menu,
  notice,
  children
}: DeskPageProps): ReactElement {
  return (
    <div className={styles.page}>
      <TopBar title="PulpiT Desk" menu={menu} notice={notice} />
      <main className={styles.main}>{children}</main>
    </div>
  )
}
