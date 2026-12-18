import { describe, expect, it } from 'vitest'
import { resourceTileFiles } from './resource-tile-files.ts'
import { buttonHitArea, hitArea } from './hit-areas.ts'
import {
  isTurnout,
  resolveTileFiles,
  turnoutRouteStates,
  type RouteState,
  type SignalMainColor,
  type TileLayers,
  type TileOptions
} from './layers.ts'

function paths(options: TileOptions): string[] {
  return resolveTileFiles(options).map(({ path }) => path)
}

const ALL_PATHS = new Set(
  Object.entries(resourceTileFiles).flatMap(([dir, files]) =>
    files.map(file => `${dir}/${file}`)
  )
)
type Variant = `${string}-${'busy' | 'locked' | 'set' | 'pressed'}.png`
function isBase<F extends string>(file: F): file is Exclude<F, Variant> {
  return !/-(busy|locked|set|pressed)\.png$/.test(file)
}
const ROUTE_STATES: RouteState[] = ['off', 'busy', 'locked', 'set']

describe('resolveTileFiles', () => {
  it('draws the grey background by default', () => {
    expect(paths({ layers: {} })).toEqual([
      'assets/tiles/background/tile-gray.png'
    ])
  })

  it('keeps the layer order', () => {
    const layers: TileLayers = {
      signalMain: 'signal-main-horizontal-top-right-red.png',
      routeStraight: 'route-horizontal-off.png',
      bumper: 'bumper-left.png',
      button: 'button-horizontal-black-top-left.png',
      routeDiagonal: 'route-diagonal-horizontal-bottom-left-off.png',
      background: 'tile-teal.png',
      signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
    }
    expect(resolveTileFiles({ layers }).map(({ layer }) => layer)).toEqual([
      'background',
      'bumper',
      'routeDiagonal',
      'routeStraight',
      'button',
      'signalMain',
      'signalRepeater'
    ])
  })

  it('applies the route state to -off graphics, default off outside a turnout', () => {
    const layers: TileLayers = {
      routeStraight: 'route-horizontal-off.png',
      routeDiagonal: 'route-diagonal-horizontal-top-left-off.png'
    }
    expect(
      paths({ layers: { routeDiagonal: layers.routeDiagonal } })
    ).toContain('assets/tiles/route-diagonal-horizontal-top-left-off.png')
    expect(
      paths({
        layers,
        routeStraightState: 'locked',
        routeDiagonalState: 'busy'
      })
    ).toEqual([
      'assets/tiles/background/tile-gray.png',
      'assets/tiles/route-diagonal-horizontal-top-left-busy.png',
      'assets/tiles/route-horizontal-locked.png'
    ])
    expect(paths({ layers, routeStraightState: 'set' })).toContain(
      'assets/tiles/route-horizontal-set.png'
    )
  })

  it('sets the straight route of a turnout by default', () => {
    const layers: TileLayers = {
      routeStraight: 'route-vertical-off.png',
      routeDiagonal: 'route-diagonal-vertical-top-left-off.png'
    }
    expect(paths({ layers })).toEqual([
      'assets/tiles/background/tile-gray.png',
      'assets/tiles/route-diagonal-vertical-top-left-off.png',
      'assets/tiles/route-vertical-set.png'
    ])
    expect(
      paths({ layers, routeStraightState: 'off', routeDiagonalState: 'set' })
    ).toEqual([
      'assets/tiles/background/tile-gray.png',
      'assets/tiles/route-diagonal-vertical-top-left-set.png',
      'assets/tiles/route-vertical-off.png'
    ])
    expect(
      paths({ layers: { routeStraight: 'route-horizontal-off.png' } })
    ).toContain('assets/tiles/route-horizontal-off.png')
  })

  it('ignores the state for graphics without -off', () => {
    const layers: TileLayers = {
      routeStraight: 'route-vertical.png',
      routeDiagonal: 'route-diagonal-top-left.png'
    }
    expect(
      paths({
        layers,
        routeStraightState: 'locked',
        routeDiagonalState: 'busy'
      })
    ).toEqual([
      'assets/tiles/background/tile-gray.png',
      'assets/tiles/route-diagonal-top-left.png',
      'assets/tiles/route-vertical.png'
    ])
  })

  it('replaces the signal colour, including white-red', () => {
    const layers: TileLayers = {
      signalMain: 'signal-main-horizontal-bottom-left-white-red.png'
    }
    expect(paths({ layers })).toContain(
      'assets/tiles/signal-main/signal-main-horizontal-bottom-left-white-red.png'
    )
    expect(paths({ layers, signalMainColor: 'green' })).toContain(
      'assets/tiles/signal-main/signal-main-horizontal-bottom-left-green.png'
    )
    expect(
      paths({
        layers: { signalMain: 'signal-main-horizontal-top-right-red.png' },
        signalMainColor: 'white-red'
      })
    ).toContain(
      'assets/tiles/signal-main/signal-main-horizontal-top-right-white-red.png'
    )
    expect(
      paths({
        layers: {
          signalRepeater: 'signal-repeater-horizontal-top-right-orange.png'
        },
        signalRepeaterColor: 'green'
      })
    ).toContain(
      'assets/tiles/signal-repeater/signal-repeater-horizontal-top-right-green.png'
    )
  })

  it('selects the pressed variant of a button and a shunting signal', () => {
    expect(
      paths({
        layers: { button: 'button-vertical-green-bottom-right.png' },
        pressed: true
      })
    ).toContain(
      'assets/tiles/button/vertical/button-vertical-green-bottom-right-pressed.png'
    )
    expect(
      paths({
        layers: {
          signalShunting: 'signal-shunting-horizontal-top-right-blue.png'
        },
        signalShuntingColor: 'white',
        pressed: true
      })
    ).toContain(
      'assets/tiles/signal-shunting/signal-shunting-horizontal-top-right-white-pressed.png'
    )
    expect(
      paths({
        layers: { button: 'button-horizontal-white-top-left.png' },
        pressed: false
      })
    ).toContain(
      'assets/tiles/button/horizontal/button-horizontal-white-top-left.png'
    )
  })

  it('resolves every combination to an existing graphic', () => {
    const resolved: string[] = []
    for (const file of resourceTileFiles['assets/tiles'].filter(isBase)) {
      const key = file.startsWith('route-diagonal')
        ? 'routeDiagonal'
        : 'routeStraight'
      for (const state of ROUTE_STATES) {
        resolved.push(
          ...paths({ layers: { [key]: file }, [`${key}State`]: state })
        )
      }
    }
    for (const file of resourceTileFiles['assets/tiles/signal-main']) {
      for (const color of [
        'red',
        'green',
        'white',
        'white-red'
      ] satisfies SignalMainColor[]) {
        resolved.push(
          ...paths({ layers: { signalMain: file }, signalMainColor: color })
        )
      }
    }
    for (const file of resourceTileFiles['assets/tiles/signal-repeater']) {
      for (const color of ['orange', 'green'] as const) {
        resolved.push(
          ...paths({
            layers: { signalRepeater: file },
            signalRepeaterColor: color
          })
        )
      }
    }
    for (const file of resourceTileFiles['assets/tiles/signal-shunting'].filter(
      isBase
    )) {
      for (const color of ['blue', 'white'] as const) {
        for (const pressed of [false, true]) {
          resolved.push(
            ...paths({
              layers: { signalShunting: file },
              signalShuntingColor: color,
              pressed
            })
          )
        }
      }
    }
    const buttons = [
      ...resourceTileFiles['assets/tiles/button/horizontal'],
      ...resourceTileFiles['assets/tiles/button/vertical']
    ].filter(isBase)
    for (const file of buttons) {
      for (const pressed of [false, true]) {
        resolved.push(...paths({ layers: { button: file }, pressed }))
      }
    }
    for (const pressed of [false, true]) {
      for (const file of resourceTileFiles[
        'assets/tiles/button-release'
      ].filter(isBase)) {
        resolved.push(...paths({ layers: { buttonRelease: file }, pressed }))
      }
      for (const file of resourceTileFiles[
        'assets/tiles/button-signal-substitute'
      ].filter(isBase)) {
        resolved.push(
          ...paths({ layers: { buttonSignalSubstitute: file }, pressed })
        )
      }
      for (const file of resourceTileFiles['assets/tiles/counter']) {
        resolved.push(...paths({ layers: { counter: file }, pressed }))
      }
      for (const file of [
        ...resourceTileFiles['assets/tiles/plus/diagonal'],
        ...resourceTileFiles['assets/tiles/plus/horizontal'],
        ...resourceTileFiles['assets/tiles/plus/vertical']
      ]) {
        resolved.push(...paths({ layers: { plus: file }, pressed }))
      }
    }
    expect(resolved.filter(path => !ALL_PATHS.has(path))).toEqual([])
  })

  it('locks the release button and presses the signal substitute button', () => {
    expect(
      paths({ layers: { buttonRelease: 'button-release.png' }, pressed: true })
    ).toContain('assets/tiles/button-release/button-release-locked.png')
    expect(
      paths({ layers: { buttonRelease: 'button-release.png' }, pressed: false })
    ).toContain('assets/tiles/button-release/button-release.png')
    expect(
      paths({
        layers: { buttonSignalSubstitute: 'button-signal-substitute.png' },
        pressed: true
      })
    ).toContain(
      'assets/tiles/button-signal-substitute/button-signal-substitute-pressed.png'
    )
    expect(
      paths({ layers: { counter: 'counter.png' }, pressed: true })
    ).toContain('assets/tiles/counter/counter.png')
  })

  it('stacks the new layers with the others, the counter on top', () => {
    const layers: TileLayers = {
      background: 'tile-teal.png',
      routeStraight: 'route-horizontal-off.png',
      signalMain: 'signal-main-horizontal-top-right-red.png',
      buttonRelease: 'button-release.png',
      counter: 'counter.png'
    }
    expect(paths({ layers, routeStraightState: 'set', pressed: true })).toEqual(
      [
        'assets/tiles/background/tile-teal.png',
        'assets/tiles/route-horizontal-set.png',
        'assets/tiles/signal-main/signal-main-horizontal-top-right-red.png',
        'assets/tiles/button-release/button-release-locked.png',
        'assets/tiles/counter/counter.png'
      ]
    )
  })

  it('draws the plus mark on top of every layer, the counter too', () => {
    const layers: TileLayers = {
      background: 'tile-teal.png',
      routeStraight: 'route-horizontal.png',
      counter: 'counter.png',
      plus: 'plus-horizontal-top-left.png'
    }
    expect(paths({ layers, pressed: true })).toEqual([
      'assets/tiles/background/tile-teal.png',
      'assets/tiles/route-horizontal.png',
      'assets/tiles/counter/counter.png',
      'assets/tiles/plus/horizontal/plus-horizontal-top-left.png'
    ])
  })

  it.each([
    ['plus-diagonal-bottom-left.png', 'diagonal'],
    ['plus-horizontal-top-right.png', 'horizontal'],
    ['plus-vertical-bottom-right.png', 'vertical']
  ] as const)('takes %s from plus/%s', (file, dir) => {
    expect(paths({ layers: { plus: file } })).toContain(
      `assets/tiles/plus/${dir}/${file}`
    )
  })
})

describe('isTurnout', () => {
  it('needs both route layers with states', () => {
    expect(
      isTurnout({
        routeStraight: 'route-horizontal-off.png',
        routeDiagonal: 'route-diagonal-horizontal-top-left-off.png'
      })
    ).toBe(true)
    expect(isTurnout({ routeStraight: 'route-horizontal-off.png' })).toBe(false)
    expect(
      isTurnout({
        routeStraight: 'route-horizontal.png',
        routeDiagonal: 'route-diagonal-horizontal-top-left-off.png'
      })
    ).toBe(false)
  })
})

describe('turnoutRouteStates', () => {
  it('sets straight when released, diagonal when pressed, none while moving', () => {
    expect(turnoutRouteStates(false, false)).toEqual({
      routeStraightState: 'set',
      routeDiagonalState: 'off'
    })
    expect(turnoutRouteStates(true, false)).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'set'
    })
    for (const pressed of [false, true]) {
      expect(turnoutRouteStates(pressed, true)).toEqual({
        routeStraightState: 'off',
        routeDiagonalState: 'off'
      })
    }
  })
})

describe('hitArea', () => {
  it('reads the position from the file name', () => {
    expect(hitArea('button-horizontal-green-top-left.png')).toEqual({
      cx: 25,
      cy: 35,
      r: 14
    })
    expect(hitArea('button-horizontal-black-bottom-right.png')).toEqual({
      cx: 101,
      cy: 89,
      r: 14
    })
    expect(hitArea('button-vertical-white-top-right.png')).toEqual({
      cx: 90,
      cy: 24,
      r: 14
    })
    expect(hitArea('button-vertical-white-bottom-left.png')).toEqual({
      cx: 35,
      cy: 100,
      r: 14
    })
    expect(hitArea('signal-shunting-horizontal-top-right-blue.png')).toEqual({
      cx: 96,
      cy: 34,
      r: 14
    })
    expect(hitArea('signal-shunting-horizontal-bottom-left-white.png')).toEqual(
      {
        cx: 30,
        cy: 89,
        r: 14
      }
    )
    expect(hitArea('signal-shunting-diagonal-bottom-left-blue.png')).toEqual({
      cx: 40,
      cy: 85,
      r: 15
    })
  })

  it('covers every button and shunting signal graphic', () => {
    const files = [
      ...resourceTileFiles['assets/tiles/button/horizontal'],
      ...resourceTileFiles['assets/tiles/button/vertical'],
      ...resourceTileFiles['assets/tiles/signal-shunting'],
      ...resourceTileFiles['assets/tiles/button-release'],
      ...resourceTileFiles['assets/tiles/button-signal-substitute']
    ]
    expect(files.filter(file => !hitArea(file))).toEqual([])
  })

  it('places the release and signal substitute buttons top left', () => {
    const area = { cx: 31, cy: 29, r: 14 }
    expect(hitArea('button-release.png')).toEqual(area)
    expect(hitArea('button-release-locked.png')).toEqual(area)
    expect(hitArea('button-signal-substitute.png')).toEqual(area)
    expect(buttonHitArea({ buttonRelease: 'button-release.png' })).toEqual(area)
    expect(
      buttonHitArea({ buttonSignalSubstitute: 'button-signal-substitute.png' })
    ).toEqual(area)
  })

  it('finds the button next to other layers', () => {
    expect(
      buttonHitArea({
        routeStraight: 'route-horizontal.png',
        counter: 'counter.png',
        button: 'button-horizontal-black-bottom-right.png'
      })
    ).toEqual({ cx: 101, cy: 89, r: 14 })
    expect(
      buttonHitArea({
        routeStraight: 'route-horizontal.png',
        buttonSignalSubstitute: 'button-signal-substitute.png'
      })
    ).toEqual({ cx: 31, cy: 29, r: 14 })
  })

  it('has no area for a tile without a button', () => {
    expect(
      buttonHitArea({ routeStraight: 'route-horizontal.png' })
    ).toBeUndefined()
    expect(buttonHitArea({ counter: 'counter.png' })).toBeUndefined()
    expect(hitArea('route-horizontal.png')).toBeUndefined()
    expect(hitArea('counter.png')).toBeUndefined()
    expect(
      buttonHitArea({ plus: 'plus-horizontal-top-left.png' })
    ).toBeUndefined()
    expect(hitArea('plus-horizontal-top-left.png')).toBeUndefined()
  })
})
