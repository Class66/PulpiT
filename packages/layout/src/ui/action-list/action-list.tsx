import type { ReactElement } from 'react'
import { Button } from '../button/button.tsx'
import styles from './action-list.module.css'

export type ActionListAction = {
  label: string
  onClick: () => void
  variant?: 'secondary' | 'danger'
}

export type ActionListItem = {
  key: string
  label: string
  // A second, quieter line under the label.
  detail?: string
  actions: readonly ActionListAction[]
}

type ActionListProps = {
  // Read out by screen readers as the name of the list.
  label: string
  items: readonly ActionListItem[]
}

// A list of rows: a label (and a detail line) with a few buttons on the right. Long lists scroll.
export function ActionList({ label, items }: ActionListProps): ReactElement {
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map(item => (
        <li key={item.key} className={styles.row}>
          <div className={styles.text}>
            <span className={styles.label}>{item.label}</span>
            {item.detail && (
              <span className={styles.detail}>{item.detail}</span>
            )}
          </div>
          <div className={styles.actions}>
            {item.actions.map(action => (
              <Button
                key={action.label}
                size="small"
                variant={action.variant}
                aria-label={`${action.label} ${item.label}`}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  )
}
