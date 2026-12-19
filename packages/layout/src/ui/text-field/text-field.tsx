import { useId, type ReactElement } from 'react'
import fieldStyles from '../field/field.module.css'
import styles from './text-field.module.css'

type TextFieldProps = {
  label: string
  value: string
  maxLength?: number
  hint?: string
  // The label beside the input, as in a toolbar; above it by default.
  inline?: boolean
  onChange: (value: string) => void
}

export function TextField({
  label,
  value,
  maxLength,
  hint,
  inline,
  onChange
}: TextFieldProps): ReactElement {
  const hintId = useId()
  return (
    <label className={inline ? fieldStyles.row : styles.field}>
      <span className={fieldStyles.label}>{label}</span>
      <input
        className={fieldStyles.control}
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
