import { describe, expect, it } from 'vitest'
import { buttonHitArea } from '../tile/hit-areas.ts'
import {
  isTurnout,
  resolveTileFiles,
  type TileLayers,
  type TileProps
} from '../tile/layers.ts'
import { resourceTileFiles } from '../tile/resource-tile-files.ts'
import { symbolPlacement } from '../tile/symbol-placement.ts'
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

  it('horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusBottomLeft stacks both routes under the button and the plus', () => {
    const layers =
      tilePresets.horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusBottomLeft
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
      'assets/tiles/button/horizontal/button-horizontal-black-top-left-pressed.png',
      'assets/tiles/plus/diagonal/plus-diagonal-bottom-left.png'
    ])
    expect(buttonHitArea(layers)).toEqual({ cx: 25, cy: 35, r: 14 })
  })

  it.each([
    [
      'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft',
      'top-left'
    ],
    [
      'horizontalOffDiagonalHorizontalTopRightOffButtonBlackBottomRightPlusTopRight',
      'top-right'
    ],
    [
      'horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusBottomLeft',
      'bottom-left'
    ],
    [
      'horizontalOffDiagonalHorizontalBottomRightOffButtonBlackTopRightPlusBottomRight',
      'bottom-right'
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

  it('diagonalTopLeftOffSignalShuntingBottomLeft draws the real teal background, diagonal route and signal', () => {
    const layers = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeft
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

  it('draws the plus mark last, from the folder of its orientation', () => {
    const withPlus = PRESETS.filter(([, layers]) => layers.plus)
    expect(withPlus).toHaveLength(16)
    for (const [, layers] of withPlus) {
      const orientation = /^plus-([a-z]+)-/.exec(layers.plus ?? '')?.[1]
      expect(resolveTileFiles({ layers }).at(-1)?.path).toBe(
        `assets/tiles/plus/${orientation}/${layers.plus}`
      )
    }
  })

  it('puts a straight-route plus in the corner opposite the diagonal route', () => {
    const opposite: Record<string, string> = {
      'top-left': 'bottom-right',
      'top-right': 'bottom-left',
      'bottom-left': 'top-right',
      'bottom-right': 'top-left'
    }
    const straightPlus = PRESETS.filter(([, layers]) =>
      /^plus-(horizontal|vertical)-/.test(layers.plus ?? '')
    )
    expect(straightPlus).toHaveLength(8)
    for (const [, layers] of straightPlus) {
      const diagonal =
        /^route-diagonal-(horizontal|vertical)-(.+)-off\.png$/.exec(
          layers.routeDiagonal ?? ''
        )
      expect(diagonal).not.toBeNull()
      const [, orientation, corner] = diagonal ?? []
      expect(layers.routeStraight).toBe(`route-${orientation}-off.png`)
      expect(layers.plus).toBe(
        `plus-${orientation}-${opposite[corner ?? '']}.png`
      )
    }
  })

  it('vertical turnout with a plus mark has its button and starts straight', () => {
    const layers =
      tilePresets.verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusTopLeft
    expect(isTurnout(layers)).toBe(true)
    expect(resolveTileFiles({ layers }).map(({ path }) => path)).toEqual([
      'assets/tiles/background/tile-teal-real.png',
      'assets/tiles/route-diagonal-vertical-top-left-off.png',
      'assets/tiles/route-vertical-set.png',
      'assets/tiles/button/vertical/button-vertical-black-top-right.png',
      'assets/tiles/plus/diagonal/plus-diagonal-top-left.png'
    ])
    expect(buttonHitArea(layers)).toEqual({ cx: 90, cy: 24, r: 14 })
  })

  it('have a place for a symbol exactly with a straight route, or as listed', () => {
    const withoutStraightRoute: string[] = [
      'diagonalTopLeftSignalShuntingBottomLeft',
      'diagonalBottomRightSignalShuntingBottomLeft',
      'diagonalTopLeftOffSignalShuntingBottomLeft',
      'diagonalBottomRightOffSignalShuntingBottomLeft',
      'diagonalTopLeftSignalShuntingTopRight',
      'diagonalBottomRightSignalShuntingTopRight',
      'diagonalTopLeftOffSignalShuntingTopRight',
      'diagonalBottomRightOffSignalShuntingTopRight',
      'buttonRelease',
      'buttonSignalSubstitute'
    ]
    const wrong = PRESETS.filter(
      ([name, layers]) =>
        (symbolPlacement(layers) !== undefined) !==
        (layers.routeStraight !== undefined ||
          withoutStraightRoute.includes(name))
    ).map(([name]) => name)
    expect(wrong).toEqual([])
  })

  // Main signals on a diagonal route are not supported yet (the desk rules know two axes only).
  it('put main signals on a horizontal or vertical route only', () => {
    const wrong = PRESETS.filter(
      ([, layers]) =>
        layers.signalMain !== undefined &&
        (layers.routeStraight === undefined ||
          layers.routeDiagonal !== undefined)
    ).map(([name]) => name)
    expect(wrong).toEqual([])
  })
})

// Checked by `npm run typecheck`: props of each preset are narrowed to its layers.
const horizontal = tilePresets.horizontalOffSignalShuntingTopRight
const diagonal = tilePresets.diagonalTopLeftOffSignalShuntingBottomLeft
const blank = tilePresets.blankGray
const turnout =
  tilePresets.horizontalOffDiagonalHorizontalBottomLeftOffButtonBlackTopLeftPlusBottomLeft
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
    clickable: true,
    symbol: 'Tm1'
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
