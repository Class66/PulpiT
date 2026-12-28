import { positionOf } from '@pulpit/layout/tile/turnout-position.ts'
import type { Srk } from '../srk/srk-engine.ts'
import type { TurnoutDrive } from './turnout-config.ts'
import type { TurnoutLink } from './turnout-link.ts'

// Throws the real turnouts as the desk ones are thrown, for those that a click throws. A press the desk
// refused or ignored changes no position, so it sends nothing. Returns the function that stops it.
export function connectTurnouts(
  srk: Pick<Srk, 'getState' | 'subscribe'>,
  drives: ReadonlyMap<string, TurnoutDrive>,
  send: TurnoutLink['send']
): () => void {
  let previous = srk.getState().turnouts

  function sendThrown(): void {
    const current = srk.getState().turnouts
    if (current === previous) {
      return
    }
    for (const [key, { address, throwsOnClick }] of drives) {
      const { pressed } = positionOf(current, key)
      const isThrown = pressed !== positionOf(previous, key).pressed
      if (throwsOnClick && isThrown) {
        send(address, pressed ? 'B' : 'A')
      }
    }
    previous = current
  }

  return srk.subscribe(sendThrown)
}
