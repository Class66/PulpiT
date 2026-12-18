import type { ReactElement } from 'react'
import { columnLabel } from '@pulpit/layout/desk-layout/column-label.ts'
import {
  backgroundOf,
  type Cell,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  backgroundPresetNames,
  type TilePresetName
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Popover } from '@pulpit/layout/ui/popover/popover.tsx'
import { TilePicker } from '@pulpit/layout/ui/tile-picker/tile-picker.tsx'
import {
  BACKGROUND_OPTIONS,
  NO_TILE
} from '../background-options/background-options.tsx'

type BackgroundMenuProps = {
  anchor: HTMLElement
  cell: Cell
  tile?: DeskTile
  onSelect: (background: TilePresetName | undefined) => void
  onClose: () => void
}

export function BackgroundMenu({
  anchor,
  cell,
  tile,
  onSelect,
  onClose
}: BackgroundMenuProps): ReactElement {
  // A tile with more than a background cannot be left without one.
  const removable = !tile || backgroundPresetNames.includes(tile.preset)
  const label = `Background of ${columnLabel(cell.column)}${cell.row + 1}`

  return (
    <Popover label={label} anchor={anchor} onClose={onClose}>
      <TilePicker
        label={label}
        hideLabel
        columns={3}
        options={
          removable
            ? BACKGROUND_OPTIONS
            : BACKGROUND_OPTIONS.filter(option => option.value !== NO_TILE)
        }
        value={(tile && backgroundOf(tile)) ?? NO_TILE}
        onChange={value =>
          onSelect(backgroundPresetNames.find(name => name === value))
        }
      />
    </Popover>
  )
}
