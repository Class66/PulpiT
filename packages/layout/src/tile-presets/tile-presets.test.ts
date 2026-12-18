import { describe, expect, it } from 'vitest'
import { buttonHitArea } from '../tile/hit-areas.ts'
import {
  isTurnout,
  resolveTileFiles,
  type TileLayers,
  type TileProps
} from '../tile/layers.ts'
import { resourceTileFiles } from '../tile/resource-tile-files.ts'
import { backgroundPresetNames, tilePresets } from './tile-presets.ts'

const ALL_PATHS = new Set(
  Object.entries(resourceTileFiles).flatMap(([dir, files]) =>
    files.map(file => `${dir}/${file}`)
  )
)
const PRESETS = Object.entries(tilePresets) as [string, TileLayers][]

describe('tilePresets', () => {
  it('use existing graphics in every state, colour and pressed variant', () => {
    const missing = PRESETS.flatMap(([name, layers]) =>
      [false, true].flatMap(pressed =>
        resolveTileFiles({
          layers,
          routeDiagonalState: 'set',
          routeStraightState: 'busy',
          pressed
        })
          .map(({ path }) => path)
          .filter(path => !ALL_PATHS.has(path))
          .map(path => `${name}: ${path}`)
      )
    )
    expect(missing).toEqual([])
  })

  it('have a hit area for every button', () => {
    const withoutArea = PRESETS.filter(
      ([, layers]) =>
        (layers.button ??
          layers.signalShunting ??
          layers.buttonRelease ??
          layers.buttonSignalSubstitute) &&
        !buttonHitArea(layers)
    ).map(([name]) => name)
    expect(withoutArea).toEqual([])
  })

  it.each([
    ['blankGray', 'tile-gray.png'],
    ['blankLightTeal', 'tile-light-teal.png'],
    ['blankLightGreen', 'tile-light-green.png'],
    ['blankTealReal', 'tile-teal-real.png'],
    ['blankGreenReal', 'tile-green-real.png'],
    ['blankDeepGreenReal', 'tile-deep-green-real.png'],
    ['blankDeepTealReal', 'tile-deep-teal-real.png']
  ] as const)('%s draws only %s and has no button', (name, file) => {
    const layers = tilePresets[name]
    expect(resolveTileFiles({ layers }).map(({ path }) => path)).toEqual([
      `assets/tiles/background/${file}`
    ])
    expect(buttonHitArea(layers)).toBeUndefined()
  })

  it('horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeft stacks both routes under the button', () => {
    const layers =
      tilePresets.horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeft
    expect(
      resolveTileFiles({
        layers,
        routeStraightState: 'locked',
        pressed: true
      }).map(({ path }) => path)
    ).toEqual([
      'assets/tiles/background/tile-teal-real.png',
      'assets/tiles/route-diagonal-horizontal-bottom-left-off.png',
      'assets/tiles/route-horizontal-locked.png',
      'assets/tiles/button/horizontal/button-horizontal-black-top-left-pressed.png'
    ])
    expect(buttonHitArea(layers)).toEqual({ cx: 25, cy: 35, r: 14 })
  })

  it.each([
    [
      'horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeft',
      'bottom-left'
    ],
    [
      'horizontalOffDiagonalHorizontalBottomRightOffButtonBlackTopRight',
      'bottom-right'
    ],
    [
      'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeft',
      'top-left'
    ]
  ] as const)('%s is a turnout set straight by default', (name, corner) => {
    const layers = tilePresets[name]
    expect(isTurnout(layers)).toBe(true)
    expect(
      resolveTileFiles({ layers })
        .slice(1, 3)
        .map(({ path }) => path)
    ).toEqual([
      `assets/tiles/route-diagonal-horizontal-${corner}-off.png`,
      'assets/tiles/route-horizontal-set.png'
    ])
  })

  it('draws bumper and vertical route graphics, which have no states', () => {
    const paths = [tilePresets.bumperTop, tilePresets.vertical].map(layers =>
      resolveTileFiles({ layers, routeStraightState: 'locked' }).map(
        ({ path }) => path
      )
    )
    expect(paths).toEqual([
      [
        'assets/tiles/background/tile-teal-real.png',
        'assets/tiles/bumper/bumper-top.png'
      ],
      [
        'assets/tiles/background/tile-teal-real.png',
        'assets/tiles/route-vertical.png'
      ]
    ])
  })

  it('changes the colour of main and repeater signals', () => {
    const main = resolveTileFiles({
      layers: tilePresets.horizontalOffSignalMainTopRight,
      signalMainColor: 'white-red'
    })
    const repeater = resolveTileFiles({
      layers: tilePresets.horizontalSignalRepeaterTopRight,
      signalRepeaterColor: 'green'
    })
    expect(main.at(-1)?.path).toBe(
      'assets/tiles/signal-main/signal-main-horizontal-top-right-white-red.png'
    )
    expect(repeater.at(-1)?.path).toBe(
      'assets/tiles/signal-repeater/signal-repeater-horizontal-top-right-green.png'
    )
  })

  it('diagonalTopLeftOffSignalShuntingBottomLeftTeal draws the real teal background, diagonal route and signal', () => {
    const layers = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeftTeal
    expect(
      resolveTileFiles({
        layers,
        routeDiagonalState: 'locked',
        signalShuntingColor: 'white',
        pressed: true
      }).map(({ path }) => path)
    ).toEqual([
      'assets/tiles/background/tile-teal-real.png',
      'assets/tiles/route-diagonal-top-left-locked.png',
      'assets/tiles/signal-shunting/signal-shunting-diagonal-bottom-left-white-pressed.png'
    ])
    expect(buttonHitArea(layers)).toEqual({ cx: 40, cy: 85, r: 15 })
  })

  it.each([
    [
      'buttonRelease',
      'button-release/button-release.png',
      'button-release/button-release-locked.png'
    ],
    [
      'buttonSignalSubstitute',
      'button-signal-substitute/button-signal-substitute.png',
      'button-signal-substitute/button-signal-substitute-pressed.png'
    ]
  ] as const)(
    '%s draws its button, released and pressed',
    (name, released, pressed) => {
      const layers = tilePresets[name]
      const draw = (isPressed: boolean): string[] =>
        resolveTileFiles({ layers, pressed: isPressed }).map(({ path }) => path)
      expect(draw(false)).toEqual([
        'assets/tiles/background/tile-teal-real.png',
        `assets/tiles/${released}`
      ])
      expect(draw(true)).toEqual([
        'assets/tiles/background/tile-teal-real.png',
        `assets/tiles/${pressed}`
      ])
      expect(buttonHitArea(layers)).toEqual({ cx: 31, cy: 29, r: 14 })
    }
  )

  it('counter draws the counter on the background, with no button', () => {
    const layers = tilePresets.counter
    expect(
      resolveTileFiles({ layers, pressed: true }).map(({ path }) => path)
    ).toEqual([
      'assets/tiles/background/tile-teal-real.png',
      'assets/tiles/counter/counter.png'
    ])
    expect(buttonHitArea(layers)).toBeUndefined()
  })
})

// Checked by `npm run typecheck`: props of each preset are narrowed to its layers.
const horizontal = tilePresets.horizontalOffSignalShuntingTopRight
const diagonal = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeftTeal
const blank = tilePresets.blankGray
const turnout =
  tilePresets.horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeft
const plain = tilePresets.horizontal
const signalMain = tilePresets.horizontalOffSignalMainTopRight
const repeater = tilePresets.horizontalSignalRepeaterTopRight
const release = tilePresets.buttonRelease
const counter = tilePresets.counter

export const presetProps = [
  {
    layers: turnout,
    routeDiagonalState: 'locked',
    routeStraightState: 'busy',
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof turnout>,
  {
    layers: plain,
    // @ts-expect-error route without states
    routeStraightState: 'locked'
  } satisfies TileProps<typeof plain>,
  {
    layers: signalMain,
    signalMainColor: 'green',
    routeStraightState: 'locked'
  } satisfies TileProps<typeof signalMain>,
  {
    layers: signalMain,
    // @ts-expect-error no button
    clickable: true
  } satisfies TileProps<typeof signalMain>,
  {
    layers: repeater,
    signalRepeaterColor: 'green'
  } satisfies TileProps<typeof repeater>,
  {
    layers: repeater,
    // @ts-expect-error no main signal
    signalMainColor: 'red'
  } satisfies TileProps<typeof repeater>,
  { layers: blank } satisfies TileProps<typeof blank>,
  {
    layers: blank,
    // @ts-expect-error no button
    clickable: true
  } satisfies TileProps<typeof blank>,
  {
    layers: blank,
    // @ts-expect-error no straight route
    routeStraightState: 'locked'
  } satisfies TileProps<typeof blank>,
  {
    layers: horizontal,
    routeStraightState: 'locked',
    signalShuntingColor: 'white',
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof horizontal>,
  {
    layers: horizontal,
    // @ts-expect-error no diagonal route
    routeDiagonalState: 'locked'
  } satisfies TileProps<typeof horizontal>,
  {
    layers: diagonal,
    routeDiagonalState: 'locked',
    signalShuntingColor: 'white',
    pressed: true,
    clickable: true
  } satisfies TileProps<typeof diagonal>,
  {
    layers: diagonal,
    // @ts-expect-error no straight route
    routeStraightState: 'locked'
  } satisfies TileProps<typeof diagonal>,
  {
    layers: release,
    pressed: true,
    clickable: true,
    onPress: () => {}
  } satisfies TileProps<typeof release>,
  {
    layers: release,
    // @ts-expect-error no straight route
    routeStraightState: 'locked'
  } satisfies TileProps<typeof release>,
  { layers: counter } satisfies TileProps<typeof counter>,
  {
    layers: counter,
    // @ts-expect-error a counter has no button
    pressed: true
  } satisfies TileProps<typeof counter>
]

describe('backgroundPresetNames', () => {
  it('has one preset for every background graphic', () => {
    const used = backgroundPresetNames.map(
      name => (tilePresets[name] as TileLayers).background
    )
    expect([...used].sort()).toEqual(
      [...resourceTileFiles['assets/tiles/background']].sort()
    )
  })
})
