import type { ComponentProps, ReactElement, ReactNode } from 'react'
import styles from './top-bar.module.css'

type TopBarProps = {
  title: string
  // Next to the title: a dropdown menu or a TopBarButton.
  menu: ReactNode
  notice?: string
  actions?: ReactNode
}

type TopBarButtonProps = Omit<ComponentProps<'button'>, 'className' | 'type'>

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

// Looks like the DropdownMenu trigger, for a bar that needs one action instead of a menu.
export function TopBarButton(props: TopBarButtonProps): ReactElement {
  return <button type="button" className={styles.button} {...props} />
}
