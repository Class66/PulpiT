import { useId, type ReactElement } from 'react'
import fieldStyles from '../field/field.module.css'
import styles from './number-field.module.css'

type NumberFieldProps = {
  label: string
  value: string
  min: number
  max: number
  valid: boolean
  hint: string
  onChange: (value: string) => void
}

export function NumberField({
  label,
  value,
  min,
  max,
  valid,
  hint,
  onChange
}: NumberFieldProps): ReactElement {
  const hintId = useId()
  return (
    <label className={styles.field}>
      <span className={fieldStyles.label}>{label}</span>
      <input
        className={`${fieldStyles.control} ${styles.input}`}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        required
        value={value}
        aria-invalid={!valid}
        aria-describedby={hintId}
        onChange={event => onChange(event.target.value)}
      />
      <span id={hintId} className={valid ? styles.hint : styles.error}>
        {hint}
      </span>
    </label>
  )
}
