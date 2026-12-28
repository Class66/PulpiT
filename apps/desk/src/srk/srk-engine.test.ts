import { describe, expect, it, vi } from 'vitest'
import type { Cell } from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  positionOf,
  TURNOUT_MOVE_MS
} from '@pulpit/layout/tile/turnout-position.ts'
import {
  createSrk,
  systemClock,
  type Srk,
  type SrkClock
} from './srk-engine.ts'
import { initialSrkState, SIGNAL_DELAY_MS } from './srk-state.ts'
import { buildSrkTopology } from './srk-topology.ts'
import { serverDesk } from './test-fixtures/server-desk.ts'

const { layout, routes } = serverDesk()
const TOPOLOGY = buildSrkTopology(layout, routes)
const TURNOUT_1: Cell = { column: 4, row: 3 }
const TURNOUT_2: Cell = { column: 14, row: 3 }
const GREEN_A: Cell = { column: 1, row: 3 }
const SZ_A: Cell = { column: 5, row: 1 }

type FakeTimer = { at: number; callback: () => void }

// Time moves only when the test moves it.
function fakeClock() {
  let time = 0
  const timers = new Set<FakeTimer>()
  const clock: SrkClock = {
    now: () => time,
    setTimer: (callback, delayMs) => {
      const timer = { at: time + delayMs, callback }
      timers.add(timer)
      return () => {
        timers.delete(timer)
      }
    }
  }
  const nextDue = (until: number) =>
    [...timers]
      .filter(timer => timer.at <= until)
      .sort((a, b) => a.at - b.at)
      .at(0)
  return {
    clock,
    timers,
    // Moves the time to `until`, firing the timers that fall due on the way.
    runUntil: (until: number) => {
      for (let due = nextDue(until); due; due = nextDue(until)) {
        timers.delete(due)
        time = due.at
        due.callback()
      }
      time = until
    },
    // Moves the time without firing anything, like a timer that runs late.
    setTime: (to: number) => {
      time = to
    }
  }
}

function turnout1(srk: Srk) {
  return positionOf(srk.getState().turnouts, '4,3')
}

// Subscribes a listener that counts the changes it hears of.
function countChanges(srk: Srk) {
  const heard = { changes: 0 }
  const unsubscribe = srk.subscribe(() => {
    heard.changes += 1
  })
  return { heard, unsubscribe }
}

describe('createSrk', () => {
  it('starts in the initial state, with its topology', () => {
    const srk = createSrk(TOPOLOGY, fakeClock().clock)
    expect(srk.getState()).toEqual(initialSrkState())
    expect(srk.topology).toBe(TOPOLOGY)
  })

  it('tells its listeners about a press and about the points arriving', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    const { heard } = countChanges(srk)

    srk.press(TURNOUT_1)
    expect(turnout1(srk)).toEqual({ pressed: true, moving: true })
    expect(heard.changes).toBe(1)

    runUntil(TURNOUT_MOVE_MS - 1)
    expect(turnout1(srk).moving).toBe(true)
    runUntil(TURNOUT_MOVE_MS)
    expect(turnout1(srk)).toEqual({ pressed: true, moving: false })
    expect(heard.changes).toBe(2)
    expect(timers.size).toBe(0)
  })

  it('sets the turnouts straight and says whether it did', () => {
    const { clock, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    countChanges(srk)
    srk.press(TURNOUT_1)
    runUntil(TURNOUT_MOVE_MS)

    expect(srk.straightenTurnouts()).toBe(true)
    expect(turnout1(srk)).toEqual({ pressed: false, moving: true })
    runUntil(2 * TURNOUT_MOVE_MS)
    expect(turnout1(srk)).toEqual({ pressed: false, moving: false })

    srk.press(GREEN_A)
    runUntil(5 * TURNOUT_MOVE_MS)
    expect(srk.straightenTurnouts()).toBe(false)
  })

  it('tells nobody about a press that changes nothing', () => {
    const srk = createSrk(TOPOLOGY, fakeClock().clock)
    const { heard } = countChanges(srk)
    const before = srk.getState()
    srk.press({ column: 0, row: 0 })
    expect(srk.getState()).toBe(before)
    expect(heard.changes).toBe(0)
  })

  it('shows a signal after SIGNAL_DELAY_MS and lets a press within it take the command back', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    const { heard } = countChanges(srk)

    srk.press(GREEN_A)
    runUntil(SIGNAL_DELAY_MS - 1)
    expect(srk.getState().shown.size).toBe(0)
    runUntil(SIGNAL_DELAY_MS)
    expect(srk.getState().shown.get('A')).toBe('proceed')
    expect(heard.changes).toBe(2)
    expect(timers.size).toBe(0)

    srk.press(GREEN_A)
    runUntil(SIGNAL_DELAY_MS + 400)
    srk.press(GREEN_A)
    expect(timers.size).toBe(0)
    runUntil(10_000)
    expect(srk.getState().shown.get('A')).toBe('proceed')
  })

  it('locks the route together with the signal, with no timer left', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    const { heard } = countChanges(srk)
    srk.press(GREEN_A)
    runUntil(SIGNAL_DELAY_MS - 1)
    expect(srk.getState().lockedRoutes.size).toBe(0)
    runUntil(SIGNAL_DELAY_MS)
    expect(srk.getState().shown.get('A')).toBe('proceed')
    expect(srk.getState().lockedRoutes.size).toBe(1)
    expect(heard.changes).toBe(2)
    expect(timers.size).toBe(0)
  })

  it('keeps flashing the substitute aspect with one timer', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    countChanges(srk)
    srk.press(SZ_A)
    runUntil(SIGNAL_DELAY_MS)
    expect(srk.getState().isFlashWhite).toBe(true)
    expect(timers.size).toBe(1)
    runUntil(SIGNAL_DELAY_MS + 500)
    expect(srk.getState().isFlashWhite).toBe(false)
    expect(timers.size).toBe(1)
  })

  it('keeps one timer, for the next due time', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    countChanges(srk)
    srk.press(TURNOUT_1)
    runUntil(400)
    srk.press(TURNOUT_2)
    expect([...timers].map(timer => timer.at)).toEqual([TURNOUT_MOVE_MS])
    runUntil(TURNOUT_MOVE_MS)
    expect([...timers].map(timer => timer.at)).toEqual([400 + TURNOUT_MOVE_MS])
  })

  it('runs no timer while nobody listens and catches up when someone does', () => {
    const { clock, timers, runUntil } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    srk.press(TURNOUT_1)
    expect(timers.size).toBe(0)
    runUntil(5000)
    expect(turnout1(srk).moving).toBe(true)

    const { heard } = countChanges(srk)
    expect(turnout1(srk).moving).toBe(false)
    expect(heard.changes).toBe(1)
  })

  it('stops its timer when the last listener leaves', () => {
    const { clock, timers } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    const first = countChanges(srk)
    const second = countChanges(srk)
    srk.press(TURNOUT_1)
    first.unsubscribe()
    expect(timers.size).toBe(1)
    second.unsubscribe()
    expect(timers.size).toBe(0)
  })

  it('applies what fell due before a press, even when the timer runs late', () => {
    const { clock, setTime } = fakeClock()
    const srk = createSrk(TOPOLOGY, clock)
    countChanges(srk)
    srk.press(TURNOUT_1)
    setTime(TURNOUT_MOVE_MS + 500)
    srk.press(TURNOUT_1)
    expect(turnout1(srk)).toEqual({ pressed: false, moving: true })
    expect(srk.getState().turnoutsArriveAt.get('4,3')).toBe(
      2 * TURNOUT_MOVE_MS + 500
    )
  })
})

describe('systemClock', () => {
  it('calls back after the delay unless the call is cancelled', () => {
    vi.useFakeTimers()
    try {
      const calls: string[] = []
      systemClock.setTimer(() => calls.push('kept'), 100)
      const cancel = systemClock.setTimer(() => calls.push('cancelled'), 100)
      cancel()
      vi.advanceTimersByTime(99)
      expect(calls).toEqual([])
      vi.advanceTimersByTime(1)
      expect(calls).toEqual(['kept'])
    } finally {
      vi.useRealTimers()
    }
  })
})
