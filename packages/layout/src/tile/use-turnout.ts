import { useEffect, useState } from 'react'

// Simulated time to throw the points.
export const TURNOUT_MOVE_MS = 1000

export type Turnout = {
  pressed: boolean
  moving: boolean
  press: () => void
}

// Button state of a turnout tile. Kept outside Tile, which stays stateless.
export function useTurnout(): Turnout {
  const [pressed, setPressed] = useState(false)
  const [moving, setMoving] = useState(false)

  useEffect(() => {
    if (!moving) {
      return undefined
    }
    const timer = setTimeout(() => setMoving(false), TURNOUT_MOVE_MS)
    return () => clearTimeout(timer)
  }, [moving])

  // Clicks while the points move are ignored.
  const press = () => {
    if (moving) {
      return
    }
    setPressed(current => !current)
    setMoving(true)
  }

  return { pressed, moving, press }
}
