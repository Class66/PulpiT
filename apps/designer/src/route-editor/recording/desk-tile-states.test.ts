import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { RouteTile } from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  pressTurnout,
  settleTurnout,
  type TurnoutPositions
} from '@pulpit/layout/tile/turnout-position.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'
import { recordingTileStates } from './desk-tile-states.ts'

const TURNOUT =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'

// Main signal, turnout, track, second turnout, background only.
const ROW: TilePresetName[] = [
  'horizontalOffSignalMainBottomLeft',
  TURNOUT,
  'horizontalOff',
  TURNOUT,
  'blankGray'
]
const DESK = ROW.reduce(
  (desk, preset, column) => placeTile(desk, { column, row: 0 }, preset),
  createDesk(5, 1)
)
const NONE: TurnoutPositions = new Map()

describe('recordingTileStates', () => {
  it('lets only the turnouts be pressed, at their straight route', () => {
    const states = recordingTileStates(DESK, [], NONE)
    expect([...states.keys()].sort()).toEqual(['1,0', '3,0'])
    expect(states.get('1,0')).toEqual({
      routeStraightState: 'set',
      routeDiagonalState: 'off',
      pressed: false,
      clickable: true
    })
  })

  it('shows a thrown turnout, and its points while they move', () => {
    const moving = pressTurnout(NONE, '1,0')
    expect(recordingTileStates(DESK, [], moving).get('1,0')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'off',
      pressed: true,
      clickable: true
    })
    const settled = settleTurnout(moving, '1,0')
    expect(recordingTileStates(DESK, [], settled).get('1,0')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'set',
      pressed: true,
      clickable: true
    })
  })

  it('locks the tiles of the route with their signals', () => {
    const tiles: RouteTile[] = [
      {
        column: 0,
        row: 0,
        signal: { layer: 'signalMain', aspect: 'green' }
      },
      { column: 2, row: 0 }
    ]
    const states = recordingTileStates(DESK, tiles, NONE)
    expect(states.get('0,0')).toEqual({
      routeStraightState: 'locked',
      signalMainColor: 'green'
    })
    expect(states.get('2,0')).toEqual({ routeStraightState: 'locked' })
  })

  it('blocks the button of a locked turnout and shows the branch it was set to', () => {
    const tiles: RouteTile[] = [{ column: 1, row: 0, points: 'diagonal' }]
    const states = recordingTileStates(DESK, tiles, NONE)
    expect(states.get('1,0')).toEqual({
      routeStraightState: 'off',
      routeDiagonalState: 'locked',
      pressed: true
    })
    expect(states.get('3,0')?.clickable).toBe(true)
  })

  it('unlocking a turnout gives its button back', () => {
    const locked = recordingTileStates(
      DESK,
      [{ column: 1, row: 0, points: 'horizontal' }],
      NONE
    )
    expect(locked.get('1,0')?.clickable).toBeUndefined()
    expect(recordingTileStates(DESK, [], NONE).get('1,0')?.clickable).toBe(true)
  })
})
