import { useCallback, useEffect, useRef, useState } from 'react'
import {
  pressTurnout,
  settleTurnout,
  TURNOUT_MOVE_MS,
  type TurnoutPositions
} from './turnout-position.ts'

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
