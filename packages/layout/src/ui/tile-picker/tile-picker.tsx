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
  // The label still names the group for screen readers.
  hideLabel?: boolean
  options: readonly TilePickerOption[]
  // A fixed number of thumbnails in a row; without it they fill the width.
  columns?: number
  value: string
  onChange: (value: string) => void
}

// Radio buttons drawn as thumbnails, all visible at once.
export function TilePicker({
  label,
  hideLabel = false,
  options,
  columns,
  value,
  onChange
}: TilePickerProps): ReactElement {
  const name = useId()
  return (
    <fieldset
      className={styles.field}
      aria-label={hideLabel ? label : undefined}
    >
      {!hideLabel && <legend className={styles.label}>{label}</legend>}
      <div
        className={columns ? styles.columns : styles.options}
        style={
          columns
            ? { gridTemplateColumns: `repeat(${columns}, max-content)` }
            : undefined
        }
      >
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
