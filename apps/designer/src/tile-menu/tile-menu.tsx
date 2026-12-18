import type { ReactElement } from 'react'
import { columnLabel } from '@pulpit/layout/desk-layout/column-label.ts'
import {
  backgroundOf,
  canHaveSymbol,
  MAX_SYMBOL_LENGTH,
  type Cell,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  backgroundPresetNames,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Popover } from '@pulpit/layout/ui/popover/popover.tsx'
import { TextField } from '@pulpit/layout/ui/text-field/text-field.tsx'
import { TilePicker } from '@pulpit/layout/ui/tile-picker/tile-picker.tsx'
import {
  BACKGROUND_OPTIONS,
  NO_TILE
} from '../background-options/background-options.tsx'
import styles from './tile-menu.module.css'

type TileMenuProps = {
  anchor: HTMLElement
  cell: Cell
  tile?: DeskTile
  onBackgroundSelect: (background: TilePresetName | undefined) => void
  onSymbolChange: (symbol: string) => void
  onClose: () => void
}

// The background of a cell and, on a tile with a place for it, its symbol.
export function TileMenu({
  anchor,
  cell,
  tile,
  onBackgroundSelect,
  onSymbolChange,
  onClose
}: TileMenuProps): ReactElement {
  // A tile with more than a background cannot be left without one.
  const removable = !tile || backgroundPresetNames.includes(tile.preset)
  const name = `${columnLabel(cell.column)}${cell.row + 1}`

  return (
    <Popover label={`Tile ${name}`} anchor={anchor} onClose={onClose}>
      <div className={styles.menu}>
        <TilePicker
          label="Background"
          columns={3}
          options={
            removable
              ? BACKGROUND_OPTIONS
              : BACKGROUND_OPTIONS.filter(option => option.value !== NO_TILE)
          }
          value={(tile && backgroundOf(tile)) ?? NO_TILE}
          onChange={value =>
            onBackgroundSelect(
              backgroundPresetNames.find(preset => preset === value)
            )
          }
        />
        {tile && canHaveSymbol(tile.preset) && (
          <TextField
            label="Symbol"
            value={tile.symbol ?? ''}
            maxLength={MAX_SYMBOL_LENGTH}
            hint={`Up to ${MAX_SYMBOL_LENGTH} characters; empty hides it.`}
            onChange={onSymbolChange}
          />
        )}
      </div>
    </Popover>
  )
}
