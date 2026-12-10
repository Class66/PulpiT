import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Z21Client } from './z21/client.ts'
import type { TurnoutInfo } from './z21/protocol.ts'
import { createTurnouts, type Turnouts } from './turnouts.ts'

const PULSE_MS = 100
const GAP_MS = 20

function createFakeZ21() {
  const calls: [number, boolean, boolean][] = []
  const events = new EventEmitter()
  const on: Z21Client['on'] = (event, listener) => {
    events.on(event, listener)
  }
  const setOutput: Z21Client['setOutput'] = (
    number,
    branch,
    activate,
    done
  ) => {
    calls.push([number, branch, activate])
    done?.()
  }
  return {
    calls,
    emit: (event: 'turnoutInfo', info: TurnoutInfo) => {
      events.emit(event, info)
    },
    on,
    setOutput,
    requestInfo: () => {}
  }
}

describe('createTurnouts', () => {
  let z21: ReturnType<typeof createFakeZ21>
  let turnouts: Turnouts

  beforeEach(() => {
    vi.useFakeTimers()
    z21 = createFakeZ21()
    turnouts = createTurnouts({
      z21,
      ids: [1, 2],
      pulseMs: PULSE_MS,
      gapMs: GAP_MS
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('drives one output at a time, releasing it before the next', async () => {
    turnouts.set(1, false)
    turnouts.set(2, true)
    expect(z21.calls).toEqual([[1, false, true]])

    await vi.runAllTimersAsync()

    expect(z21.calls).toEqual([
      [1, false, true],
      [1, false, false],
      [2, true, true],
      [2, true, false]
    ])
  })

  it('keeps only the latest waiting click per turnout', async () => {
    turnouts.set(1, false)
    turnouts.set(2, true)
    turnouts.set(2, false)

    await vi.runAllTimersAsync()

    expect(z21.calls.filter(([number]) => number === 2)).toEqual([
      [2, false, true],
      [2, false, false]
    ])
  })

  it('ignores a repeat of the move being driven', async () => {
    turnouts.set(1, true)
    turnouts.set(1, true)

    await vi.runAllTimersAsync()

    expect(z21.calls).toEqual([
      [1, true, true],
      [1, true, false]
    ])
  })

  it('releases the active output on stop and drops the queue', async () => {
    const done = vi.fn()
    turnouts.set(1, false)
    turnouts.set(2, true)

    turnouts.stop(done)
    await vi.runAllTimersAsync()
    turnouts.set(2, true)

    expect(done).toHaveBeenCalledOnce()
    expect(z21.calls).toEqual([
      [1, false, true],
      [1, false, false]
    ])
  })

  it('tracks commanded and reported positions separately', () => {
    turnouts.set(1, true)
    z21.emit('turnoutInfo', { turnoutNumber: 2, position: 'A' })

    expect(turnouts.getState()).toEqual({
      localState: { 1: 'B', 2: 'unknown' },
      z21State: { 1: 'unknown', 2: 'A' }
    })
  })

  it('rejects an unknown turnout number', () => {
    expect(() => turnouts.set(9, false)).toThrow('Unknown turnout number')
  })
})
