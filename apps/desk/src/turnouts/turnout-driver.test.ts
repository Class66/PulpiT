import { describe, expect, it, vi } from 'vitest'
import { createSrk, type SrkClock } from '../srk/srk-engine.ts'
import { buildSrkTopology } from '../srk/srk-topology.ts'
import { serverDesk } from '../srk/test-fixtures/server-desk.ts'
import { parseTurnoutDrives } from './turnout-config.ts'
import { connectTurnouts } from './turnout-driver.ts'

const { layout, routes } = serverDesk()
const topology = buildSrkTopology(layout, routes)
const { drives } = parseTurnoutDrives(
  {
    turnouts: {
      '2': { z21: 4 },
      '3': { z21: 2, throwsOnClick: false },
      '5': { z21: 1 }
    }
  },
  topology.turnouts,
  [1, 2, 3, 4]
)

// A clock the test moves; timers fire when it does.
function fakeClock() {
  let now = 0
  let timer: { callback: () => void; at: number } | undefined
  const clock: SrkClock = {
    now: () => now,
    setTimer: (callback, delayMs) => {
      timer = { callback, at: now + delayMs }
      return () => {
        timer = undefined
      }
    }
  }
  return {
    clock,
    pass(ms: number) {
      now += ms
      if (timer && timer.at <= now) {
        timer.callback()
      }
    }
  }
}

function cellOf(symbol: string) {
  const [key] = [...topology.turnouts].find(([, name]) => name === symbol)!
  const [column, row] = key.split(',').map(Number)
  return { column, row }
}

function connected() {
  const { clock, pass } = fakeClock()
  const srk = createSrk(topology, clock)
  const send = vi.fn()
  const stop = connectTurnouts(srk, drives, send)
  return { srk, send, stop, pass }
}

describe('connectTurnouts', () => {
  it('sends the z21 address of a clicked turnout, diverging and back', () => {
    const { srk, send, pass } = connected()

    srk.press(cellOf('2'))
    pass(1000)
    srk.press(cellOf('2'))
    pass(1000)
    srk.press(cellOf('5'))

    expect(send.mock.calls).toEqual([
      [4, 'B'],
      [4, 'A'],
      [1, 'B']
    ])
  })

  it('sends nothing for a turnout that only a route throws, or one that is not mapped', () => {
    const { srk, send } = connected()

    srk.press(cellOf('3'))
    srk.press(cellOf('1'))

    expect(send).not.toHaveBeenCalled()
  })

  it('sends nothing for a press the desk ignores while the points move', () => {
    const { srk, send } = connected()

    srk.press(cellOf('2'))
    srk.press(cellOf('2'))

    expect(send).toHaveBeenCalledExactlyOnceWith(4, 'B')
  })

  it('sends nothing once stopped', () => {
    const { srk, send, stop } = connected()

    stop()
    srk.press(cellOf('2'))

    expect(send).not.toHaveBeenCalled()
  })
})
