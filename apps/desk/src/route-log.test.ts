import { describe, expect, it, vi } from 'vitest'
import { connectRouteLog } from './route-log.ts'

const ROUTES = [{ name: '<F -> D -> B)' }, { name: '<F -> E -> C -> A>' }]

// A fake SRK whose locked routes are set by the test, which then notifies the listener.
function fakeSrk(locked: number[] = []) {
  let state = { lockedRoutes: new Set(locked) }
  let listener: (() => void) | undefined
  const unsubscribe = vi.fn()
  const srk = {
    topology: { routes: ROUTES } as never,
    getState: () => state as never,
    subscribe: (callback: () => void) => {
      listener = callback
      return unsubscribe
    }
  }
  return {
    srk,
    unsubscribe,
    // A new state: with new locked routes, or (no argument) the same ones.
    change: (next?: number[]) => {
      state = next ? { lockedRoutes: new Set(next) } : { ...state }
      listener?.()
    }
  }
}

describe('connectRouteLog', () => {
  it('logs nothing about routes locked before it connected', () => {
    const log = vi.fn()
    const { srk, change } = fakeSrk([0])
    connectRouteLog(srk, log)
    change()
    expect(log).not.toHaveBeenCalled()
  })

  it('logs a route that locks', () => {
    const log = vi.fn()
    const { srk, change } = fakeSrk()
    connectRouteLog(srk, log)
    change([1])
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'Route locked: <F -> E -> C -> A>'
    )
  })

  it('logs a route that is released', () => {
    const log = vi.fn()
    const { srk, change } = fakeSrk([0])
    connectRouteLog(srk, log)
    change([])
    expect(log).toHaveBeenCalledExactlyOnceWith('Route released: <F -> D -> B)')
  })

  it('logs both when one route replaces another', () => {
    const log = vi.fn()
    const { srk, change } = fakeSrk([0])
    connectRouteLog(srk, log)
    change([1])
    expect(log.mock.calls).toEqual([
      ['Route locked: <F -> E -> C -> A>'],
      ['Route released: <F -> D -> B)']
    ])
  })

  it('logs nothing when the locked routes stay the same', () => {
    const log = vi.fn()
    const { srk, change } = fakeSrk()
    connectRouteLog(srk, log)
    change([0])
    log.mockClear()
    change([0])
    expect(log).not.toHaveBeenCalled()
  })

  it('stops listening when stopped', () => {
    const { srk, unsubscribe } = fakeSrk()
    connectRouteLog(srk, vi.fn())()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})
