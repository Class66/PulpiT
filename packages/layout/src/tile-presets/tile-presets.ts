import type { TileLayers } from '../tile/layers.ts'

// Names are stored in layout files: do not rename a preset once it is used.
export const tilePresets = {
  // Backgrounds only.
  blankGray: {
    background: 'tile-gray.png'
  },
  blankLightTeal: {
    background: 'tile-light-teal.png'
  },
  blankLightGreen: {
    background: 'tile-light-green.png'
  },
  blankTealReal: {
    background: 'tile-teal-real.png'
  },
  blankGreenReal: {
    background: 'tile-green-real.png'
  },
  blankDeepGreenReal: {
    background: 'tile-deep-green-real.png'
  },
  blankDeepTealReal: {
    background: 'tile-deep-teal-real.png'
  },
  blankGrayReal: {
    background: 'tile-gray-real.png'
  },
  blankGreen: {
    background: 'tile-green.png'
  },
  blankTeal: {
    background: 'tile-teal.png'
  },
  blankVeryLightTeal: {
    background: 'tile-very-light-teal.png'
  },
  // Routes.
  horizontal: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png'
  },
  horizontalOff: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png'
  },
  vertical: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png'
  },
  verticalOff: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png'
  },
  diagonalTopLeftOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left-off.png'
  },
  diagonalTopRightOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right-off.png'
  },
  diagonalBottomLeftOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-left-off.png'
  },
  diagonalBottomRightOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right-off.png'
  },
  // Bumpers.
  bumperTop: {
    background: 'tile-teal-real.png',
    bumper: 'bumper-top.png'
  },
  bumperLeft: {
    background: 'tile-teal-real.png',
    bumper: 'bumper-left.png'
  },
  // Turnouts with a plus mark by the diagonal route.
  horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-horizontal-top-left-off.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-black-bottom-left.png',
    plus: 'plus-diagonal-top-left.png'
  },
  horizontalOffDiagonalHorizontalTopRightOffButtonBlackBottomRightPlusTopRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-top-right-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-bottom-right.png',
      plus: 'plus-diagonal-top-right.png'
    },
  horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusBottomLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-bottom-left-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-top-left.png',
      plus: 'plus-diagonal-bottom-left.png'
    },
  horizontalOffDiagonalHorizontalBottomRightOffButtonBlackTopRightPlusBottomRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-bottom-right-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-top-right.png',
      plus: 'plus-diagonal-bottom-right.png'
    },
  verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-vertical-top-left-off.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-black-top-right.png',
    plus: 'plus-diagonal-top-left.png'
  },
  verticalOffDiagonalVerticalTopRightOffButtonBlackTopLeftPlusTopRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-vertical-top-right-off.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-black-top-left.png',
    plus: 'plus-diagonal-top-right.png'
  },
  verticalOffDiagonalVerticalBottomLeftOffButtonBlackBottomRightPlusBottomLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-bottom-left-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-bottom-right.png',
      plus: 'plus-diagonal-bottom-left.png'
    },
  verticalOffDiagonalVerticalBottomRightOffButtonBlackBottomLeftPlusBottomRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-bottom-right-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-bottom-left.png',
      plus: 'plus-diagonal-bottom-right.png'
    },
  // Turnouts with a plus mark by the straight route.
  horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusHorizontalBottomRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-top-left-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-bottom-left.png',
      plus: 'plus-horizontal-bottom-right.png'
    },
  horizontalOffDiagonalHorizontalTopRightOffButtonBlackBottomRightPlusHorizontalBottomLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-top-right-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-bottom-right.png',
      plus: 'plus-horizontal-bottom-left.png'
    },
  horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusHorizontalTopRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-bottom-left-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-top-left.png',
      plus: 'plus-horizontal-top-right.png'
    },
  horizontalOffDiagonalHorizontalBottomRightOffButtonBlackTopRightPlusHorizontalTopLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-horizontal-bottom-right-off.png',
      routeStraight: 'route-horizontal-off.png',
      button: 'button-horizontal-black-top-right.png',
      plus: 'plus-horizontal-top-left.png'
    },
  verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusVerticalBottomRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-top-left-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-top-right.png',
      plus: 'plus-vertical-bottom-right.png'
    },
  verticalOffDiagonalVerticalTopRightOffButtonBlackTopLeftPlusVerticalBottomLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-top-right-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-top-left.png',
      plus: 'plus-vertical-bottom-left.png'
    },
  verticalOffDiagonalVerticalBottomLeftOffButtonBlackBottomRightPlusVerticalTopRight:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-bottom-left-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-bottom-right.png',
      plus: 'plus-vertical-top-right.png'
    },
  verticalOffDiagonalVerticalBottomRightOffButtonBlackBottomLeftPlusVerticalTopLeft:
    {
      background: 'tile-teal-real.png',
      routeDiagonal: 'route-diagonal-vertical-bottom-right-off.png',
      routeStraight: 'route-vertical-off.png',
      button: 'button-vertical-black-bottom-left.png',
      plus: 'plus-vertical-top-left.png'
    },
  // Main signals.
  horizontalSignalMainTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalMain: 'signal-main-horizontal-top-left-red.png'
  },
  horizontalSignalMainTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalMain: 'signal-main-horizontal-top-right-red.png'
  },
  horizontalSignalMainBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalMain: 'signal-main-horizontal-bottom-left-red.png'
  },
  horizontalSignalMainBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalMain: 'signal-main-horizontal-bottom-right-red.png'
  },
  horizontalOffSignalMainTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-top-left-red.png'
  },
  horizontalOffSignalMainTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-top-right-red.png'
  },
  horizontalOffSignalMainBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-bottom-left-red.png'
  },
  horizontalOffSignalMainBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalMain: 'signal-main-horizontal-bottom-right-red.png'
  },
  // Repeater signals.
  horizontalSignalRepeaterTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-top-left-orange.png'
  },
  horizontalSignalRepeaterTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
  },
  horizontalSignalRepeaterBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-bottom-left-orange.png'
  },
  horizontalSignalRepeaterBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-bottom-right-orange.png'
  },
  horizontalOffSignalRepeaterTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalRepeater: 'signal-repeater-horizontal-top-left-orange.png'
  },
  horizontalOffSignalRepeaterTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
  },
  horizontalOffSignalRepeaterBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalRepeater: 'signal-repeater-horizontal-bottom-left-orange.png'
  },
  horizontalOffSignalRepeaterBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalRepeater: 'signal-repeater-horizontal-bottom-right-orange.png'
  },
  // Shunting signals.
  horizontalSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalShunting: 'signal-shunting-horizontal-top-left-blue.png'
  },
  horizontalSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  },
  horizontalSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalShunting: 'signal-shunting-horizontal-bottom-left-blue.png'
  },
  horizontalSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalShunting: 'signal-shunting-horizontal-bottom-right-blue.png'
  },
  horizontalOffSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-top-left-blue.png'
  },
  horizontalOffSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  },
  horizontalOffSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-bottom-left-blue.png'
  },
  horizontalOffSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-bottom-right-blue.png'
  },
  diagonalTopLeftSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  diagonalBottomRightSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  diagonalTopLeftOffSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  diagonalBottomRightOffSignalShuntingBottomLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  diagonalTopLeftSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left.png',
    signalShunting: 'signal-shunting-diagonal-top-right-blue.png'
  },
  diagonalBottomRightSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right.png',
    signalShunting: 'signal-shunting-diagonal-top-right-blue.png'
  },
  diagonalTopRightSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right.png',
    signalShunting: 'signal-shunting-diagonal-top-left-blue.png'
  },
  diagonalTopRightSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right.png',
    signalShunting: 'signal-shunting-diagonal-bottom-right-blue.png'
  },
  diagonalBottomLeftSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-left.png',
    signalShunting: 'signal-shunting-diagonal-top-left-blue.png'
  },
  diagonalBottomLeftSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-left.png',
    signalShunting: 'signal-shunting-diagonal-bottom-right-blue.png'
  },
  diagonalTopLeftOffSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left-off.png',
    signalShunting: 'signal-shunting-diagonal-top-right-blue.png'
  },
  diagonalBottomRightOffSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right-off.png',
    signalShunting: 'signal-shunting-diagonal-top-right-blue.png'
  },
  diagonalTopRightOffSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right-off.png',
    signalShunting: 'signal-shunting-diagonal-top-left-blue.png'
  },
  diagonalTopRightOffSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-right-blue.png'
  },
  diagonalBottomLeftOffSignalShuntingTopLeft: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-left-off.png',
    signalShunting: 'signal-shunting-diagonal-top-left-blue.png'
  },
  diagonalBottomLeftOffSignalShuntingBottomRight: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-left-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-right-blue.png'
  },
  // Routes with a green or white button.
  horizontalButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalButtonGreenTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-top-right.png'
  },
  horizontalButtonGreenBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-bottom-left.png'
  },
  horizontalButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-bottom-right.png'
  },
  horizontalButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-top-left.png'
  },
  horizontalButtonWhiteTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-top-right.png'
  },
  horizontalButtonWhiteBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-bottom-left.png'
  },
  horizontalButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-bottom-right.png'
  },
  horizontalOffButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalOffButtonGreenTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-top-right.png'
  },
  horizontalOffButtonGreenBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-bottom-left.png'
  },
  horizontalOffButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-bottom-right.png'
  },
  horizontalOffButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-top-left.png'
  },
  horizontalOffButtonWhiteTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-top-right.png'
  },
  horizontalOffButtonWhiteBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-bottom-left.png'
  },
  horizontalOffButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-bottom-right.png'
  },
  verticalButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-green-top-left.png'
  },
  verticalButtonGreenTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-green-top-right.png'
  },
  verticalButtonGreenBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-green-bottom-left.png'
  },
  verticalButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-green-bottom-right.png'
  },
  verticalButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-white-top-left.png'
  },
  verticalButtonWhiteTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-white-top-right.png'
  },
  verticalButtonWhiteBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-white-bottom-left.png'
  },
  verticalButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png',
    button: 'button-vertical-white-bottom-right.png'
  },
  verticalOffButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-green-top-left.png'
  },
  verticalOffButtonGreenTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-green-top-right.png'
  },
  verticalOffButtonGreenBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-green-bottom-left.png'
  },
  verticalOffButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-green-bottom-right.png'
  },
  verticalOffButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-white-top-left.png'
  },
  verticalOffButtonWhiteTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-white-top-right.png'
  },
  verticalOffButtonWhiteBottomLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-white-bottom-left.png'
  },
  verticalOffButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical-off.png',
    button: 'button-vertical-white-bottom-right.png'
  },
  // Desk devices.
  buttonRelease: {
    background: 'tile-teal-real.png',
    buttonRelease: 'button-release.png'
  },
  buttonSignalSubstitute: {
    background: 'tile-teal-real.png',
    buttonSignalSubstitute: 'button-signal-substitute.png'
  },
  counter: {
    background: 'tile-teal-real.png',
    counter: 'counter.png'
  }
} as const satisfies Record<string, TileLayers>

export type TilePresetName = keyof typeof tilePresets

// Presets that are a background alone.
export const backgroundPresetNames = (
  Object.keys(tilePresets) as TilePresetName[]
).filter(name => Object.keys(tilePresets[name]).join() === 'background')
