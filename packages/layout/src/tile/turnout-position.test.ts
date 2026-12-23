import { describe, expect, it } from 'vitest'
import {
  positionOf,
  pressTurnout,
  settleTurnout,
  type TurnoutPositions
} from './turnout-position.ts'

const NONE: TurnoutPositions = new Map()

describe('positionOf', () => {
  it('is straight and not moving for a turnout never thrown', () => {
    expect(positionOf(NONE, '1,1')).toEqual({ pressed: false, moving: false })
  })
})

describe('pressTurnout', () => {
  it('throws the points at once and marks them as moving', () => {
    const positions = pressTurnout(NONE, '1,1')
    expect(positionOf(positions, '1,1')).toEqual({
      pressed: true,
      moving: true
    })
  })

  it('ignores a press while the points move', () => {
    const moving = pressTurnout(NONE, '1,1')
    expect(pressTurnout(moving, '1,1')).toBe(moving)
  })

  it('throws the points back after they settled', () => {
    const settled = settleTurnout(pressTurnout(NONE, '1,1'), '1,1')
    expect(positionOf(pressTurnout(settled, '1,1'), '1,1')).toEqual({
      pressed: false,
      moving: true
    })
  })

  it('keeps every turnout on its own', () => {
    const positions = pressTurnout(pressTurnout(NONE, '1,1'), '2,1')
    expect(positionOf(positions, '1,1').moving).toBe(true)
    expect(positionOf(positions, '2,1').moving).toBe(true)
    expect(positionOf(positions, '3,1')).toEqual({
      pressed: false,
      moving: false
    })
    const settled = settleTurnout(positions, '1,1')
    expect(positionOf(settled, '1,1').moving).toBe(false)
    expect(positionOf(settled, '2,1').moving).toBe(true)
  })

  it('does not change the positions it was given', () => {
    const before = pressTurnout(NONE, '1,1')
    pressTurnout(before, '2,1')
    settleTurnout(before, '1,1')
    expect([...before.keys()]).toEqual(['1,1'])
    expect(positionOf(before, '1,1').moving).toBe(true)
    expect(NONE.size).toBe(0)
  })
})

describe('settleTurnout', () => {
  it('keeps the thrown position', () => {
    const settled = settleTurnout(pressTurnout(NONE, '1,1'), '1,1')
    expect(positionOf(settled, '1,1')).toEqual({
      pressed: true,
      moving: false
    })
  })

  it('changes nothing for a turnout that is not moving', () => {
    expect(settleTurnout(NONE, '1,1')).toBe(NONE)
    const settled = settleTurnout(pressTurnout(NONE, '1,1'), '1,1')
    expect(settleTurnout(settled, '1,1')).toBe(settled)
  })
})
