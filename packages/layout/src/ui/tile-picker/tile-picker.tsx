import { useId, type ReactElement, type ReactNode } from 'react'
import styles from './tile-picker.module.css'

export type TilePickerOption = {
  value: string
  // Read by screen readers and shown on hover; the preview is what is seen.
  label: string
  preview: ReactNode
}

type TilePickerProps = {
  label: string
  options: readonly TilePickerOption[]
  value: string
  onChange: (value: string) => void
}

// Radio buttons drawn as thumbnails, all visible at once.
export function TilePicker({
  label,
  options,
  value,
  onChange
}: TilePickerProps): ReactElement {
  const name = useId()
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.options}>
        {options.map(option => (
          <label
            key={option.value}
            className={styles.option}
            title={option.label}
          >
            <input
              className={styles.input}
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              aria-label={option.label}
              onChange={() => onChange(option.value)}
            />
            <span className={styles.preview}>{option.preview}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
