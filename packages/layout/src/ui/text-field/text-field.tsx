import { useId, type ReactElement } from 'react'
import styles from './text-field.module.css'

type TextFieldProps = {
  label: string
  value: string
  maxLength?: number
  hint?: string
  onChange: (value: string) => void
}

export function TextField({
  label,
  value,
  maxLength,
  hint,
  onChange
}: TextFieldProps): ReactElement {
  const hintId = useId()
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        className={styles.input}
        type="text"
        autoComplete="off"
        spellCheck={false}
        maxLength={maxLength}
        value={value}
        aria-describedby={hint ? hintId : undefined}
        onChange={event => onChange(event.target.value)}
      />
      {hint && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
    </label>
  )
}
