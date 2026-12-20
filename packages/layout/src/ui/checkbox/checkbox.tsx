import type { ReactElement } from 'react'
import fieldStyles from '../field/field.module.css'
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
    <label className={fieldStyles.row}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={checked}
        onChange={event => onChange(event.target.checked)}
      />
      <span className={fieldStyles.label}>{label}</span>
    </label>
  )
}
