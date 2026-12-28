import type { TurnoutPositions } from '@pulpit/layout/tile/turnout-position.ts'
import type { SrkCommand } from './srk-topology.ts'

// A command changes what its signal shows only after this long; a press within it takes the command back.
export const SIGNAL_DELAY_MS = 1000
// The substitute aspect alternates between white + red and red.
export const SUBSTITUTE_FLASH_MS = 500
// A route locks after its signals and turnouts have matched it for this long.
export const ROUTE_LOCK_DELAY_MS = 1000

// What the SRK module knows at a moment; only pressTile, straightenTurnouts and advance make a new one.
export type SrkState = {
  // By cell key, as in the designer.
  turnouts: TurnoutPositions
  // When the moving points arrive (ms), by cell key.
  turnoutsArriveAt: ReadonlyMap<string, number>
  // What the operator set, by signal name; a signal missing here is at stop.
  commands: ReadonlyMap<string, SrkCommand>
  // What the signals show, by signal name; a signal missing here shows stop.
  shown: ReadonlyMap<string, SrkCommand>
  // When a signal starts showing its command (ms), by signal name.
  shownAt: ReadonlyMap<string, number>
  // The signals whose release button lamp is lit.
  lamps: ReadonlySet<string>
  // The routes that are locked, by their index in the topology.
  lockedRoutes: ReadonlySet<number>
  // When a route that matches locks (ms), by its index in the topology.
  lockAt: ReadonlyMap<number, number>
  // Whether a substitute signal shows white + red now (it alternates with red).
  isFlashWhite: boolean
  // When the substitute aspect alternates next (ms); undefined while no signal shows it.
  flashAt?: number
  // Why the last press was refused, until the next press.
  notice?: string
}

// Every turnout straight, every signal at stop, nothing pending.
export function initialSrkState(): SrkState {
  return {
    turnouts: new Map(),
    turnoutsArriveAt: new Map(),
    commands: new Map(),
    shown: new Map(),
    shownAt: new Map(),
    lamps: new Set(),
    lockedRoutes: new Set(),
    lockAt: new Map(),
    isFlashWhite: false
  }
}
