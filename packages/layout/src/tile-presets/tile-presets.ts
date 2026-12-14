import type { TileLayers } from '../tile/layers.ts'

// Names are stored in layout files: do not rename a preset once it is used.
export const tilePresets = {
  blankGray: {
    background: 'tile-gray.png'
  },
  blankLightTeal: {
    background: 'tile-light-teal.png'
  },
  blankLightGreen: {
    background: 'tile-light-green.png'
  },
  blankVeryLightTeal: {
    background: 'tile-very-light-teal.png'
  },
  horizontalOffSignalShuntingTopRight: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  },
  diagonalTopLeftOffSignalShuntingBottomLeftTeal: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-top-left-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  horizontal: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png'
  },
  vertical: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-vertical.png'
  },
  horizontalOff: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png'
  },
  bumperTop: {
    background: 'tile-very-light-teal.png',
    bumper: 'bumper-top.png'
  },
  bumperLeft: {
    background: 'tile-very-light-teal.png',
    bumper: 'bumper-left.png'
  },
  diagonalTopRightOff: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-top-right-off.png'
  },
  diagonalBottomRightOff: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-bottom-right-off.png'
  },
  horizontalButtonGreenBottomRight: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-bottom-right.png'
  },
  horizontalButtonWhiteBottomRight: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-bottom-right.png'
  },
  horizontalButtonGreenTopLeft: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalButtonWhiteTopLeft: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-top-left.png'
  },
  horizontalSignalRepeaterTopRight: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
  },
  horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeft: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-horizontal-bottom-left-off.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-black-top-left.png'
  },
  horizontalOffDiagonalHorizontalBottomRightOffButtonBlackTopRight: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-horizontal-bottom-right-off.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-black-top-right.png'
  },
  horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeft: {
    background: 'tile-very-light-teal.png',
    routeDiagonal: 'route-diagonal-horizontal-top-left-off.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-black-bottom-left.png'
  },
  horizontalOffSignalMainTopRight: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-top-right-red.png'
  },
  horizontalOffSignalMainBottomLeft: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-bottom-left-red.png'
  },
  horizontalOffButtonGreenTopLeft: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalOffButtonWhiteTopLeft: {
    background: 'tile-very-light-teal.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-top-left.png'
  }
} as const satisfies Record<string, TileLayers>

export type TilePresetName = keyof typeof tilePresets
