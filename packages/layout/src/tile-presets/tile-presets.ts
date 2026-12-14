import type { TileLayers } from '../tile/layers.ts'

// Names are stored in layout files: do not rename a preset once it is used.
export const tilePresets = {
  horizontalOffSignalShuntingTopRight: {
    background: 'tile-gray.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  },
  diagonalTopLeftOffSignalShuntingBottomLeftTeal: {
    background: 'tile-teal.png',
    routeDiagonal: 'route-diagonal-top-left-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  }
} as const satisfies Record<string, TileLayers>

export type TilePresetName = keyof typeof tilePresets
