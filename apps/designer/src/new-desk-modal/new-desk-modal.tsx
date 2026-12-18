import { useState, type ReactElement } from 'react'
import {
  isValidDeskColumns,
  isValidDeskRows,
  MAX_DESK_COLUMNS,
  MAX_DESK_ROWS,
  MIN_DESK_SIZE
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  backgroundPresetNames,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { Dialog, DialogActions } from '@pulpit/layout/ui/dialog/dialog.tsx'
import { NumberField } from '@pulpit/layout/ui/number-field/number-field.tsx'
import { TilePicker } from '@pulpit/layout/ui/tile-picker/tile-picker.tsx'
import {
  BACKGROUND_OPTIONS,
  NO_TILE
} from '../background-options/background-options.tsx'
import styles from './new-desk-modal.module.css'

const DEFAULT_COLUMNS = 12
const DEFAULT_ROWS = 8

type NewDeskModalProps = {
  onCancel: () => void
  onSave: (columns: number, rows: number, fill?: TilePresetName) => void
}

export function NewDeskModal({
  onCancel,
  onSave
}: NewDeskModalProps): ReactElement {
  const [columns, setColumns] = useState(String(DEFAULT_COLUMNS))
  const [rows, setRows] = useState(String(DEFAULT_ROWS))
  const [fill, setFill] = useState<string>(NO_TILE)
  // Number('') is 0, so an empty field is invalid too.
  const columnsValid = isValidDeskColumns(Number(columns))
  const rowsValid = isValidDeskRows(Number(rows))

  return (
    <Dialog title="New desk" onClose={onCancel}>
      <form
        className={styles.form}
        onSubmit={event => {
          event.preventDefault()
          if (columnsValid && rowsValid) {
            onSave(
              Number(columns),
              Number(rows),
              backgroundPresetNames.find(name => name === fill)
            )
          }
        }}
      >
        <div className={styles.fields}>
          <NumberField
            label="Columns (x axis)"
            value={columns}
            min={MIN_DESK_SIZE}
            max={MAX_DESK_COLUMNS}
            valid={columnsValid}
            hint={`A whole number from ${MIN_DESK_SIZE} to ${MAX_DESK_COLUMNS}`}
            onChange={setColumns}
          />
          <NumberField
            label="Rows (y axis)"
            value={rows}
            min={MIN_DESK_SIZE}
            max={MAX_DESK_ROWS}
            valid={rowsValid}
            hint={`A whole number from ${MIN_DESK_SIZE} to ${MAX_DESK_ROWS}`}
            onChange={setRows}
          />
        </div>
        <TilePicker
          label="Default tiles background"
          options={BACKGROUND_OPTIONS}
          value={fill}
          onChange={setFill}
        />
        <DialogActions>
          <Button onClick={onCancel}>Cancel</Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!columnsValid || !rowsValid}
          >
            OK
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
