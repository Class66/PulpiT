import type { ReactElement } from 'react'
import { Button } from '../button/button.tsx'
import styles from './action-list-item.module.css'

export type ActionListAction = {
  label: string
  onClick: () => void
  variant?: 'secondary' | 'danger'
}

export type ActionListItemProps = {
  label: string
  // A second, quieter line under the label.
  detail?: string
  actions: readonly ActionListAction[]
}

type DescriptionProps = Pick<ActionListItemProps, 'label' | 'detail'>

// The text of a row: a label and, under it, an optional quieter detail line.
function Description({ label, detail }: DescriptionProps): ReactElement {
  return (
    <div className={styles.text}>
      <span className={styles.label}>{label}</span>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  )
}

// One row of an action list: a description with a few buttons on the right.
export function ActionListItem({
  label,
  detail,
  actions
}: ActionListItemProps): ReactElement {
  return (
    <li className={styles.row}>
      <Description label={label} detail={detail} />
      <div className={styles.actions}>
        {actions.map(action => (
          <Button
            key={action.label}
            size="small"
            variant={action.variant}
            aria-label={`${action.label} ${label}`}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </li>
  )
}
