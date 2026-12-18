import {
  backgroundPresetNames,
  tilePresets
} from '@pulpit/layout/tile-presets/tile-presets.ts'
import { Tile } from '@pulpit/layout/tile/tile.tsx'
import type { TilePickerOption } from '@pulpit/layout/ui/tile-picker/tile-picker.tsx'

// The value of the picker option that leaves a cell empty.
export const NO_TILE = ''

export const BACKGROUND_OPTIONS: TilePickerOption[] = [
  { value: NO_TILE, label: 'No tile', preview: 'None' },
  ...backgroundPresetNames.map(name => ({
    value: name,
    label: name,
    preview: <Tile layers={tilePresets[name]} />
  }))
]
