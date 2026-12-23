import type { ReactElement } from 'react'
import {
  ActionListItem,
  type ActionListItemProps
} from '../action-list-item/action-list-item.tsx'
import styles from './action-list.module.css'

export type ActionListEntry = ActionListItemProps & {
  key: string
}

type ActionListProps = {
  // Read out by screen readers as the name of the list.
  label: string
  items: readonly ActionListEntry[]
}

// A list of rows. Long lists scroll.
export function ActionList({ label, items }: ActionListProps): ReactElement {
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map(({ key, ...item }) => (
        <ActionListItem key={key} {...item} />
      ))}
    </ul>
  )
}
