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
  horizontalOffSignalShuntingTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
  },
  diagonalTopLeftOffSignalShuntingBottomLeftTeal: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-left-off.png',
    signalShunting: 'signal-shunting-diagonal-bottom-left-blue.png'
  },
  horizontal: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png'
  },
  vertical: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-vertical.png'
  },
  horizontalOff: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png'
  },
  bumperTop: {
    background: 'tile-teal-real.png',
    bumper: 'bumper-top.png'
  },
  bumperLeft: {
    background: 'tile-teal-real.png',
    bumper: 'bumper-left.png'
  },
  diagonalTopRightOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-top-right-off.png'
  },
  diagonalBottomRightOff: {
    background: 'tile-teal-real.png',
    routeDiagonal: 'route-diagonal-bottom-right-off.png'
  },
  horizontalButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-bottom-right.png'
  },
  horizontalButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-bottom-right.png'
  },
  horizontalButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    button: 'button-horizontal-white-top-left.png'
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
  horizontalSignalRepeaterTopRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal.png',
    signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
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
  horizontalOffButtonGreenTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-top-left.png'
  },
  horizontalOffButtonGreenBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-green-bottom-right.png'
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
  horizontalOffButtonWhiteBottomRight: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-bottom-right.png'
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
  horizontalOffButtonWhiteTopLeft: {
    background: 'tile-teal-real.png',
    routeStraight: 'route-horizontal-off.png',
    button: 'button-horizontal-white-top-left.png'
  },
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
  },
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
    }
} as const satisfies Record<string, TileLayers>

export type TilePresetName = keyof typeof tilePresets

// Presets that are a background alone.
export const backgroundPresetNames = (
  Object.keys(tilePresets) as TilePresetName[]
).filter(name => Object.keys(tilePresets[name]).join() === 'background')
