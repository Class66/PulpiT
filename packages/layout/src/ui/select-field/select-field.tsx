import type { ReactElement } from 'react'
import styles from './select-field.module.css'

type SelectFieldProps<T extends string> = {
  label: string
  value: T | undefined
  options: readonly T[]
  emptyLabel: string
  onChange: (value: T | undefined) => void
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  emptyLabel,
  onChange
}: SelectFieldProps<T>): ReactElement {
  return (
    <label className={styles.field}>
      {label}
      <select
        className={styles.select}
        value={value ?? ''}
        onChange={event =>
          onChange(options.find(option => option === event.target.value))
        }
      >
        <option value="">{emptyLabel}</option>
        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
