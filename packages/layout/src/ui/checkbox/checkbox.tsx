import type { ReactElement } from 'react'
import styles from './checkbox.module.css'

type CheckboxProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Checkbox({
  label,
  checked,
  onChange
}: CheckboxProps): ReactElement {
  return (
    <label className={styles.field}>
      <input
        type="checkbox"
        checked={checked}
        onChange={event => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}
