import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile,
  tileAt,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { TilePresetName } from '@pulpit/layout/tile-presets/tile-presets.ts'
import {
  IDLE_RECORDER,
  recorderReducer,
  START_NOTICES,
  type RecorderAction,
  type RecorderState
} from './route-recorder.ts'

const TURNOUT =
  'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'

// Row 0: main signal, track, turnout, shunting signal, background only. Row 1: a track below the turnout.
const ROW_0: TilePresetName[] = [
  'horizontalSignalMainBottomLeft',
  'horizontalOff',
  TURNOUT,
  'horizontalSignalShuntingBottomLeft',
  'blankGray'
]
const DESK: DeskLayout = [...ROW_0.entries()].reduce(
  (desk, [column, preset]) => placeTile(desk, { column, row: 0 }, preset),
  placeTile(createDesk(5, 2), { column: 2, row: 1 }, 'vertical')
)

function tile(column: number, row = 0): DeskTile {
  const found = tileAt(DESK, { column, row })
  if (!found) {
    throw new Error(`no tile at (${column}, ${row})`)
  }
  return found
}

function click(
  state: RecorderState,
  column: number,
  row = 0,
  points?: 'horizontal' | 'vertical' | 'diagonal'
): RecorderState {
  const action: RecorderAction = {
    type: 'click',
    layout: DESK,
    tile: tile(column, row),
    ...(points && { points })
  }
  return recorderReducer(state, action)
}

const train = recorderReducer(IDLE_RECORDER, { type: 'start', kind: 'train' })
const shunting = recorderReducer(IDLE_RECORDER, {
  type: 'start',
  kind: 'shunting'
})
const cellsOf = (state: RecorderState) =>
  state.tiles.map(({ column, row }) => [column, row])

describe('recorderReducer', () => {
  it('starts a recording of the given kind with nothing recorded', () => {
    expect(train).toEqual({ kind: 'train', tiles: [], notice: undefined })
    expect(shunting.kind).toBe('shunting')
  })

  it('a new start drops what was recorded', () => {
    const recorded = click(train, 0)
    expect(
      recorderReducer(recorded, { type: 'start', kind: 'shunting' })
    ).toEqual({ kind: 'shunting', tiles: [], notice: undefined })
  })

  it('stops with an empty recorder', () => {
    expect(recorderReducer(click(train, 0), { type: 'stop' })).toBe(
      IDLE_RECORDER
    )
  })

  it('ignores clicks while nothing is recorded', () => {
    expect(click(IDLE_RECORDER, 0)).toBe(IDLE_RECORDER)
  })

  describe('the first tile', () => {
    it('a train route starts at a main signal', () => {
      expect(cellsOf(click(train, 0))).toEqual([[0, 0]])
    })

    it.each([
      ['a track', 1],
      ['a turnout', 2],
      ['a shunting signal', 3]
    ])('a train route does not start at %s: it says so', (_name, column) => {
      const state = click(train, column)
      expect(state.tiles).toEqual([])
      expect(state.notice).toBe(START_NOTICES.train)
    })

    it('a shunting route starts at a main or a shunting signal', () => {
      expect(cellsOf(click(shunting, 0))).toEqual([[0, 0]])
      expect(cellsOf(click(shunting, 3))).toEqual([[3, 0]])
    })

    it.each([
      ['a track', 1],
      ['a turnout', 2]
    ])('a shunting route does not start at %s: it says so', (_name, column) => {
      const state = click(shunting, column)
      expect(state.tiles).toEqual([])
      expect(state.notice).toBe(START_NOTICES.shunting)
    })

    it('a tile without a route is ignored, with no message', () => {
      expect(click(train, 4)).toBe(train)
      expect(click(shunting, 4)).toBe(shunting)
    })

    it('clears the message once the route has started', () => {
      const refused = click(train, 1)
      expect(click(refused, 0).notice).toBeUndefined()
    })
  })

  describe('the next tiles', () => {
    const started = click(train, 0)

    it('appends a neighbour of the last tile', () => {
      expect(cellsOf(click(started, 1))).toEqual([
        [0, 0],
        [1, 0]
      ])
    })

    it('ignores a tile that is not a neighbour, with no message', () => {
      expect(click(started, 3)).toBe(started)
      expect(click(started, 2, 1)).toBe(started)
    })

    it('ignores a diagonal cell', () => {
      const atTrack = click(started, 1)
      expect(click(atTrack, 2, 1)).toBe(atTrack)
    })

    it('ignores a tile without a route, with no message', () => {
      const atShunting = click(click(click(started, 1), 2, 0, 'horizontal'), 3)
      expect(click(atShunting, 4)).toBe(atShunting)
    })

    it('stores the points of a turnout', () => {
      const route = click(click(started, 1), 2, 0, 'diagonal')
      expect(route.tiles.at(-1)).toEqual({
        column: 2,
        row: 0,
        points: 'diagonal'
      })
    })

    it('unlocks the last tile only', () => {
      const route = click(click(started, 1), 2, 0, 'horizontal')
      expect(click(route, 1)).toBe(route)
      expect(cellsOf(click(route, 2))).toEqual([
        [0, 0],
        [1, 0]
      ])
    })

    it('unlocking the first tile lets another tile start the route', () => {
      const empty = click(started, 0)
      expect(empty.tiles).toEqual([])
      expect(click(empty, 1).notice).toBe(START_NOTICES.train)
    })

    it('keeps the kind', () => {
      expect(click(started, 1).kind).toBe('train')
    })
  })
})
