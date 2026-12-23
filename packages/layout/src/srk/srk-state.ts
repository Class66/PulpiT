import type { TurnoutPositions } from '../tile/turnout-position.ts'

// What the SRK module knows at a moment; only pressTile and advance make a new one.
export type SrkState = {
  // By cell key, as in the designer.
  turnouts: TurnoutPositions
  // When the moving points arrive (ms), by cell key.
  turnoutsArriveAt: ReadonlyMap<string, number>
}

// Every turnout straight, nothing moving.
export function initialSrkState(): SrkState {
  return { turnouts: new Map(), turnoutsArriveAt: new Map() }
}
