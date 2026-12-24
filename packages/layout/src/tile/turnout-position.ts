// Simulated time to throw the points.
export const TURNOUT_MOVE_MS = 1000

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
