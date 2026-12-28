import { describe, expect, it, vi } from 'vitest'
import { createSrk, type SrkClock } from '../srk/srk-engine.ts'
import { buildSrkTopology } from '../srk/srk-topology.ts'
import { serverDesk } from '../srk/test-fixtures/server-desk.ts'
import { parseTurnoutDrives, parseTurnoutRoutes } from './turnout-config.ts'
import { connectTurnouts, straightenAll } from './turnout-driver.ts'

const { layout, routes } = serverDesk()
const topology = buildSrkTopology(layout, routes)
const { drives } = parseTurnoutDrives(
  {
    turnouts: {
      '2': { z21: 4 },
      '3': { z21: 2, throwsOnClick: false },
      '4': { z21: 3, throwsOnClick: false },
      '5': { z21: 1 }
    }
  },
  topology.turnouts,
  [1, 2, 3, 4]
)
const LONG_ROUTE = '<F -> E -> C -> A>'
const SHORT_ROUTE = '<F -> E -> C)'
const { routeMoves } = parseTurnoutRoutes(
  {
    routes: {
      [LONG_ROUTE]: { '3': 'straight', '4': 'diverging' },
      [SHORT_ROUTE]: { '4': 'diverging' }
    }
  },
  topology.turnouts,
  drives,
  topology.routes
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

// The cell of the button that does the action on the signal.
function buttonOf(action: 'proceed' | 'shunting' | 'release', signal: string) {
  const [key] = [...topology.buttons].find(
    ([, button]) =>
      button.action === action && 'signal' in button && button.signal === signal
  )!
  const [column, row] = key.split(',').map(Number)
  return { column, row }
}

function connected() {
  const { clock, pass } = fakeClock()
  const srk = createSrk(topology, clock)
  const send = vi.fn()
  const stop = connectTurnouts(srk, { drives, routeMoves }, send)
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

describe('connectTurnouts with routes', () => {
  // Sets the desk turnouts as the routes from F through E and C need them, and forgets what that sent.
  function turnoutsSet() {
    const desk = connected()
    for (const symbol of ['1', '2', '4']) {
      desk.srk.press(cellOf(symbol))
    }
    desk.pass(1000)
    desk.send.mockClear()
    return desk
  }

  const LONG_MOVES = [
    [2, 'A'],
    [3, 'B']
  ]

  function lockedNames(srk: ReturnType<typeof createSrk>) {
    return [...srk.getState().lockedRoutes].map(
      index => topology.routes[index].name
    )
  }

  it('sends the positions of a route once, when it locks', () => {
    const { srk, send, pass } = turnoutsSet()

    srk.press(buttonOf('proceed', 'F'))
    srk.press(buttonOf('proceed', 'C'))
    expect(send).not.toHaveBeenCalled()
    pass(1000)
    pass(1000)

    expect(lockedNames(srk)).toEqual([LONG_ROUTE])
    expect(send.mock.calls).toEqual(LONG_MOVES)
  })

  it('sends nothing when the route is released', () => {
    const { srk, send, pass } = turnoutsSet()
    srk.press(buttonOf('proceed', 'F'))
    srk.press(buttonOf('proceed', 'C'))
    pass(1000)
    expect(lockedNames(srk)).toEqual([LONG_ROUTE])
    send.mockClear()

    srk.press(buttonOf('proceed', 'F'))
    srk.press(buttonOf('proceed', 'C'))
    pass(1000)
    srk.press(buttonOf('release', 'F'))

    expect(lockedNames(srk)).toEqual([])
    expect(send).not.toHaveBeenCalled()
  })

  it('does not repeat a locked route when another one locks or is released', () => {
    const { srk, send, pass } = turnoutsSet()
    const otherRoute = '<Tm1 -> Tm2 -> buffer) shunting'
    srk.press(buttonOf('proceed', 'F'))
    srk.press(buttonOf('proceed', 'C'))
    pass(1000)
    send.mockClear()

    srk.press(buttonOf('shunting', 'Tm1'))
    pass(1000)
    expect(lockedNames(srk)).toEqual([LONG_ROUTE, otherRoute])

    srk.press(buttonOf('shunting', 'Tm1'))
    pass(1000)
    srk.press(buttonOf('release', 'Tm1'))
    expect(lockedNames(srk)).toEqual([LONG_ROUTE])

    expect(send).not.toHaveBeenCalled()
  })

  it('sends the list of a longer route that replaces a shorter one', () => {
    const { srk, send, pass } = turnoutsSet()

    srk.press(buttonOf('proceed', 'F'))
    pass(1000)
    expect(lockedNames(srk)).toEqual([SHORT_ROUTE])
    expect(send.mock.calls).toEqual([[3, 'B']])
    send.mockClear()

    srk.press(buttonOf('proceed', 'C'))
    pass(1000)

    expect(lockedNames(srk)).toEqual([LONG_ROUTE])
    expect(send.mock.calls).toEqual(LONG_MOVES)
  })

  it('sends nothing for a route that is not listed', () => {
    const { srk, send, pass } = connected()

    srk.press(buttonOf('proceed', 'A'))
    pass(1000)

    expect(lockedNames(srk)).toEqual(['<A -> B -> D)'])
    expect(send).not.toHaveBeenCalled()
  })
})

describe('straightenAll', () => {
  const ALL_STRAIGHT = [
    [4, 'A'],
    [2, 'A'],
    [3, 'A'],
    [1, 'A']
  ]

  it('sends every mapped turnout straight, also one that only a route throws', () => {
    const { srk, send } = connected()

    straightenAll(srk, drives, send)

    expect(send.mock.calls).toEqual(ALL_STRAIGHT)
  })

  it('sets the desk turnouts straight, the unmapped one too', () => {
    const { srk, send, pass } = connected()
    srk.press(cellOf('1'))
    srk.press(cellOf('2'))
    pass(1000)
    send.mockClear()

    straightenAll(srk, drives, send)

    expect(
      [...srk.getState().turnouts.values()].map(({ pressed }) => pressed)
    ).toEqual([false, false])
    // Turnout 2 goes twice: as thrown on the desk and by the button. The server drives it once.
    expect(send.mock.calls).toEqual([[4, 'A'], ...ALL_STRAIGHT])
  })

  it('sends nothing while a signal is set and its route not locked yet', () => {
    const { srk, send } = connected()
    srk.press(buttonOf('proceed', 'A'))

    straightenAll(srk, drives, send)

    expect(send).not.toHaveBeenCalled()
  })

  it('sends nothing while a route is locked', () => {
    const { srk, send, pass } = connected()
    srk.press(buttonOf('proceed', 'A'))
    pass(1000)

    straightenAll(srk, drives, send)

    expect(send).not.toHaveBeenCalled()
  })
})
