import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Z21Client } from './z21/client.ts'
import type { TurnoutInfo } from './z21/protocol.ts'
import { createTurnouts, type Turnouts } from './turnouts.ts'

const PULSE_MS = 100
const GAP_MS = 20

function createFakeZ21() {
  const calls: [number, boolean, boolean][] = []
  const unsent: (() => void)[] = []
  const events = new EventEmitter()
  const on: Z21Client['on'] = (event, listener) => {
    events.on(event, listener)
  }
  // Like the UDP client, `done` fires later, once the datagram has been sent.
  const setOutput: Z21Client['setOutput'] = (
    number,
    branch,
    activate,
    done
  ) => {
    calls.push([number, branch, activate])
    if (done) {
      unsent.push(done)
    }
  }
  return {
    calls,
    flush: () => unsent.splice(0).forEach(done => done()),
    emit: (event: 'turnoutInfo', info: TurnoutInfo) => {
      events.emit(event, info)
    },
    on,
    setOutput,
    requestInfo: vi.fn<Z21Client['requestInfo']>()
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

  describe('switching queue', () => {
    it('holds the output for pulseMs, then pauses gapMs before the next', async () => {
      turnouts.set(1, false)
      turnouts.set(2, true)
      expect(z21.calls).toEqual([[1, false, true]])

      await vi.advanceTimersByTimeAsync(PULSE_MS - 1)
      expect(z21.calls).toHaveLength(1)

      await vi.advanceTimersByTimeAsync(1)
      expect(z21.calls).toEqual([
        [1, false, true],
        [1, false, false]
      ])

      await vi.advanceTimersByTimeAsync(GAP_MS - 1)
      expect(z21.calls).toHaveLength(2)

      await vi.advanceTimersByTimeAsync(1)
      expect(z21.calls.at(-1)).toEqual([2, true, true])

      await vi.runAllTimersAsync()
      expect(z21.calls.at(-1)).toEqual([2, true, false])
      expect(z21.calls).toHaveLength(4)
    })

    it('keeps only the latest waiting click per turnout', async () => {
      turnouts.set(1, false)
      turnouts.set(2, true)
      turnouts.set(2, false)

      await vi.runAllTimersAsync()

      expect(z21.calls).toEqual([
        [1, false, true],
        [1, false, false],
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

    it('queues the opposite move of the turnout being driven', async () => {
      turnouts.set(1, true)
      turnouts.set(1, false)

      await vi.runAllTimersAsync()

      expect(z21.calls).toEqual([
        [1, true, true],
        [1, true, false],
        [1, false, true],
        [1, false, false]
      ])
    })

    it('drops a waiting move when the click returns to the one being driven', async () => {
      turnouts.set(1, true)
      turnouts.set(1, false)
      turnouts.set(1, true)

      await vi.runAllTimersAsync()

      expect(z21.calls).toEqual([
        [1, true, true],
        [1, true, false]
      ])
    })

    it('drives the same move again once the queue has drained', async () => {
      turnouts.set(1, true)
      await vi.runAllTimersAsync()
      turnouts.set(1, true)
      await vi.runAllTimersAsync()

      expect(z21.calls).toHaveLength(4)
    })

    it('asks for the position after activating an output', () => {
      turnouts.set(2, true)

      expect(z21.requestInfo).toHaveBeenCalledExactlyOnceWith(2)
    })
  })

  describe('stop', () => {
    it('releases the active output and reports done only after it was sent', async () => {
      const done = vi.fn()
      turnouts.set(1, false)
      turnouts.set(2, true)

      turnouts.stop(done)

      expect(z21.calls).toEqual([
        [1, false, true],
        [1, false, false]
      ])
      expect(done).not.toHaveBeenCalled()

      z21.flush()
      await vi.runAllTimersAsync()

      expect(done).toHaveBeenCalledOnce()
      expect(z21.calls).toHaveLength(2)
    })

    it('reports done right away when nothing is being driven', () => {
      const done = vi.fn()

      turnouts.stop(done)

      expect(done).toHaveBeenCalledOnce()
      expect(z21.calls).toEqual([])
    })

    it('ignores clicks made after it', async () => {
      const onChange = vi.fn()
      turnouts.on('change', onChange)

      turnouts.stop()
      turnouts.set(2, true)
      await vi.runAllTimersAsync()

      expect(turnouts.getState().localState[2]).toBe('unknown')
      expect(onChange).not.toHaveBeenCalled()
      expect(z21.calls).toEqual([])
    })
  })

  describe('state', () => {
    it('tracks commanded and reported positions separately', () => {
      turnouts.set(1, true)
      z21.emit('turnoutInfo', { turnoutNumber: 2, position: 'A' })

      expect(turnouts.getState()).toEqual({
        localState: { 1: 'B', 2: 'unknown' },
        z21State: { 1: 'unknown', 2: 'A' }
      })
    })

    it('emits change on a click and on a z21 report', () => {
      const onChange = vi.fn()
      turnouts.on('change', onChange)

      turnouts.set(1, false)
      expect(onChange).toHaveBeenCalledTimes(1)

      z21.emit('turnoutInfo', { turnoutNumber: 1, position: 'A' })
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(turnouts.getState())
    })

    it('ignores reports about turnouts that are not configured', () => {
      const onChange = vi.fn()
      turnouts.on('change', onChange)

      z21.emit('turnoutInfo', { turnoutNumber: 9, position: 'A' })

      expect(turnouts.getState().z21State).toEqual({
        1: 'unknown',
        2: 'unknown'
      })
      expect(onChange).not.toHaveBeenCalled()
    })

    it('refresh asks for every configured turnout', () => {
      turnouts.refresh()

      expect(z21.requestInfo.mock.calls).toEqual([[1], [2]])
    })

    it('rejects an unknown turnout number', () => {
      expect(() => turnouts.set(9, false)).toThrow('Unknown turnout number')
      expect(z21.calls).toEqual([])
    })
  })
})
