import {
  positionOf,
  type TurnoutPositions
} from '@pulpit/layout/tile/turnout-position.ts'
import type { Srk } from '../srk/srk-engine.ts'
import type { SrkState } from '../srk/srk-state.ts'
import type { TurnoutSetup } from './turnout-config.ts'
import type { TurnoutLink } from './turnout-link.ts'

// Sets the desk turnouts straight and, unless the desk refuses that, every mapped real turnout too: also
// those the desk already shows straight, as nothing tells where their points lie.
export function straightenAll(
  srk: Pick<Srk, 'straightenTurnouts'>,
  drives: TurnoutSetup['drives'],
  send: TurnoutLink['send']
): void {
  if (!srk.straightenTurnouts()) {
    return
  }
  for (const { address } of drives.values()) {
    send(address, 'A')
  }
}

// Throws the real turnouts: as the desk ones are thrown, for those that a click throws, and as a route
// that has just locked lists them. A press the desk refused or ignored changes no position, and releasing
// a route moves nothing. Returns the function that stops it.
export function connectTurnouts(
  srk: Pick<Srk, 'getState' | 'subscribe' | 'topology'>,
  { drives, routeMoves }: Pick<TurnoutSetup, 'drives' | 'routeMoves'>,
  send: TurnoutLink['send']
): () => void {
  let previous = srk.getState()

  function sendClicked(
    before: TurnoutPositions,
    after: TurnoutPositions
  ): void {
    for (const [key, { address, throwsOnClick }] of drives) {
      const { pressed } = positionOf(after, key)
      const isThrown = pressed !== positionOf(before, key).pressed
      if (throwsOnClick && isThrown) {
        send(address, pressed ? 'B' : 'A')
      }
    }
  }

  function sendLocked(
    before: SrkState['lockedRoutes'],
    after: SrkState['lockedRoutes']
  ): void {
    for (const index of after) {
      if (before.has(index)) {
        continue
      }
      const { name } = srk.topology.routes[index]
      for (const { address, position } of routeMoves.get(name) ?? []) {
        send(address, position)
      }
    }
  }

  function sendChanges(): void {
    const current = srk.getState()
    if (current.turnouts !== previous.turnouts) {
      sendClicked(previous.turnouts, current.turnouts)
    }
    if (current.lockedRoutes !== previous.lockedRoutes) {
      sendLocked(previous.lockedRoutes, current.lockedRoutes)
    }
    previous = current
  }

  return srk.subscribe(sendChanges)
}
