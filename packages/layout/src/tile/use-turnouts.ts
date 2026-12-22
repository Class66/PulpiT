import { useCallback, useEffect, useRef, useState } from 'react'
import { TURNOUT_MOVE_MS } from './use-turnout.ts'

export type TurnoutPosition = {
  pressed: boolean
  moving: boolean
}

// By cell key: a turnout that is not listed has never been thrown (straight, not moving).
export type TurnoutPositions = ReadonlyMap<string, TurnoutPosition>

const STRAIGHT: TurnoutPosition = { pressed: false, moving: false }

export function positionOf(
  positions: TurnoutPositions,
  key: string
): TurnoutPosition {
  return positions.get(key) ?? STRAIGHT
}

// Throws the points at once; they stay `moving` until settleTurnout. Ignored while they move.
export function pressTurnout(
  positions: TurnoutPositions,
  key: string
): TurnoutPositions {
  const { pressed, moving } = positionOf(positions, key)
  if (moving) {
    return positions
  }
  return new Map(positions).set(key, { pressed: !pressed, moving: true })
}

// The points have arrived.
export function settleTurnout(
  positions: TurnoutPositions,
  key: string
): TurnoutPositions {
  const position = positions.get(key)
  if (!position?.moving) {
    return positions
  }
  return new Map(positions).set(key, { ...position, moving: false })
}

export type Turnouts = {
  positions: TurnoutPositions
  press: (key: string) => void
  // Every turnout back to straight, e.g. when a recording ends.
  reset: () => void
}

// Many turnouts at once, each with its own move timer. Kept outside Tile, which stays stateless.
export function useTurnouts(): Turnouts {
  const [positions, setPositions] = useState<TurnoutPositions>(() => new Map())
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  // A timer for every turnout that started moving.
  useEffect(() => {
    for (const [key, { moving }] of positions) {
      if (moving && !timers.current.has(key)) {
        timers.current.set(
          key,
          setTimeout(() => {
            timers.current.delete(key)
            setPositions(current => settleTurnout(current, key))
          }, TURNOUT_MOVE_MS)
        )
      }
    }
  }, [positions])

  const clearTimers = useCallback(() => {
    for (const timer of timers.current.values()) {
      clearTimeout(timer)
    }
    timers.current.clear()
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  const press = useCallback((key: string) => {
    setPositions(current => pressTurnout(current, key))
  }, [])

  const reset = useCallback(() => {
    clearTimers()
    setPositions(new Map())
  }, [clearTimers])

  return { positions, press, reset }
}
