import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { pressTile, setTurnouts, setTurnoutsRefusal } from './srk-commands.ts'
import { initialSrkState, type SrkState } from './srk-state.ts'
import { advance, nextDueAt } from './srk-time.ts'
import type { SrkTopology } from './srk-topology.ts'

// Time in ms and one-shot timers, injected so that tests need no real time.
export type SrkClock = {
  now: () => number
  // Calls back after delayMs; the returned function cancels the call.
  setTimer: (callback: () => void, delayMs: number) => () => void
}

export const systemClock: SrkClock = {
  now: () => performance.now(),
  setTimer: (callback, delayMs) => {
    const timer = setTimeout(callback, delayMs)
    return () => clearTimeout(timer)
  }
}

// The SRK module running one desk: it holds the state and hands out each new one.
export type Srk = {
  topology: SrkTopology
  getState: () => SrkState
  press: (cell: Cell) => void
  // Sets the turnouts in `diverging` (cell keys) diverging and the rest straight; false when refused.
  setTurnouts: (diverging: ReadonlySet<string>) => boolean
  // Time runs only while someone listens; returns the function that stops listening.
  subscribe: (listener: () => void) => () => void
}

export function createSrk(
  topology: SrkTopology,
  clock: SrkClock = systemClock
): Srk {
  let state = initialSrkState()
  const listeners = new Set<() => void>()
  let cancelTimer: (() => void) | undefined

  function stopTimer(): void {
    cancelTimer?.()
    cancelTimer = undefined
  }

  // One timer, for the next due time. A timer that fires early finds nothing due and sets another.
  function startTimer(): void {
    stopTimer()
    const dueAt = nextDueAt(state)
    if (dueAt === undefined || listeners.size === 0) {
      return
    }
    cancelTimer = clock.setTimer(
      () => {
        cancelTimer = undefined
        update(advance(state, topology, clock.now()))
      },
      Math.max(0, dueAt - clock.now())
    )
  }

  function update(next: SrkState): void {
    const hasChanged = next !== state
    state = next
    startTimer()
    if (hasChanged) {
      for (const listener of listeners) {
        listener()
      }
    }
  }

  return {
    topology,
    getState: () => state,
    press: cell => {
      const now = clock.now()
      update(pressTile(advance(state, topology, now), topology, cell, now))
    },
    setTurnouts: diverging => {
      const now = clock.now()
      const current = advance(state, topology, now)
      const isAccepted = setTurnoutsRefusal(current) === undefined
      update(setTurnouts(current, topology, diverging, now))
      return isAccepted
    },
    subscribe: listener => {
      listeners.add(listener)
      // Catches up with the time that passed while nobody listened.
      update(advance(state, topology, clock.now()))
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          stopTimer()
        }
      }
    }
  }
}
