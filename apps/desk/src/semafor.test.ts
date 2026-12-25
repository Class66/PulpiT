import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SrkCommand, SrkRoute } from '@pulpit/layout/srk/srk-topology.ts'
import {
  connectSemafor,
  fetchSemaforConfig,
  SEMAFOR_CONFIG_URL,
  semaforUrls,
  type SemaforConfig
} from './semafor.ts'

const CONFIG: SemaforConfig = {
  url: 'http://pc2:4000',
  signals: {
    F: {
      semaphore: 'Sm1',
      aspects: { stop: 'S1', proceed: 'S2', substitute: 'SZ' },
      routes: { '<F -> E -> C -> A>': { proceed: 'S11' } }
    },
    C: { semaphore: 'Sm3', aspects: { stop: 'S1', proceed: 'S2' } },
    Tm1: { semaphore: 'Tm1', aspects: { stop: 'MS1', shunting: 'MS2' } }
  }
}

function route(name: string, ...signals: string[]): SrkRoute {
  return {
    name,
    start: signals[0],
    signals: signals.map(signal => ({ signal, command: 'proceed' })),
    turnouts: [],
    keys: [],
    lockedStates: new Map()
  }
}

// Route 0 is <F -> D -> B), route 1 is <F -> E -> C -> A>.
const TOPOLOGY = {
  routes: [route('<F -> D -> B)', 'F'), route('<F -> E -> C -> A>', 'F', 'C')]
}

type Shown = [string, SrkCommand][]

function signalState(shown: Shown = [], locked: number[] = []) {
  return { shown: new Map(shown), lockedRoutes: new Set(locked) }
}

const urlsOf = (shown?: Shown, locked?: number[]) =>
  semaforUrls(CONFIG, signalState(shown, locked), TOPOLOGY)

describe('semaforUrls', () => {
  it('gives every mapped signal its stop code', () => {
    expect([...urlsOf().values()]).toEqual([
      'http://pc2:4000/Sm1/S1',
      'http://pc2:4000/Sm3/S1',
      'http://pc2:4000/Tm1/MS1'
    ])
  })

  it('keeps a real signal at stop until its route locks', () => {
    expect(urlsOf([['F', 'proceed']]).get('F')).toBe('http://pc2:4000/Sm1/S1')
  })

  it('uses the default code on a locked route without its own codes', () => {
    expect(urlsOf([['F', 'proceed']], [0]).get('F')).toBe(
      'http://pc2:4000/Sm1/S2'
    )
  })

  it("changes all signals of a locked route, with the route's own codes", () => {
    const urls = urlsOf(
      [
        ['F', 'proceed'],
        ['C', 'proceed']
      ],
      [1]
    )

    expect(urls.get('F')).toBe('http://pc2:4000/Sm1/S11')
    expect(urls.get('C')).toBe('http://pc2:4000/Sm3/S2')
  })

  it('falls back to the default for an aspect the route does not list', () => {
    expect(urlsOf([], [1]).get('F')).toBe('http://pc2:4000/Sm1/S1')
  })

  it('sends substitute without a route', () => {
    expect(urlsOf([['F', 'substitute']]).get('F')).toBe(
      'http://pc2:4000/Sm1/SZ'
    )
  })

  it('leaves out unmapped signals and aspects', () => {
    const urls = urlsOf([
      ['Tm1', 'substitute'],
      ['B', 'proceed']
    ])

    expect(urls.has('Tm1')).toBe(false)
    expect(urls.has('B')).toBe(false)
  })
})

// F's repeaters: Sp1 follows its codes, Sp2 only has a default; Tm1 has no code for substitute.
const REPEATER_CONFIG: SemaforConfig = {
  url: CONFIG.url,
  signals: {
    F: {
      ...CONFIG.signals.F,
      repeaters: {
        Sp1: { default: 'SP1', codes: { S2: 'SP2', S11: 'SP3' } },
        Sp2: { default: 'SP1' }
      }
    },
    Tm1: {
      ...CONFIG.signals.Tm1,
      repeaters: { Sp3: { default: 'SP1', codes: { MS2: 'SP4' } } }
    }
  }
}

const repeaterUrlsOf = (shown?: Shown, locked?: number[]) =>
  semaforUrls(REPEATER_CONFIG, signalState(shown, locked), TOPOLOGY)

describe('semaforUrls with repeaters', () => {
  it('gives a repeater its default while the main signal is at stop', () => {
    const urls = repeaterUrlsOf()

    expect(urls.get('F>Sp1')).toBe('http://pc2:4000/Sp1/SP1')
    expect(urls.get('F>Sp2')).toBe('http://pc2:4000/Sp2/SP1')
  })

  it("follows the main signal's code, the route's own code included", () => {
    expect(repeaterUrlsOf([['F', 'proceed']], [0]).get('F>Sp1')).toBe(
      'http://pc2:4000/Sp1/SP2'
    )
    expect(repeaterUrlsOf([['F', 'proceed']], [1]).get('F>Sp1')).toBe(
      'http://pc2:4000/Sp1/SP3'
    )
  })

  it('gives the default for a main code it does not list', () => {
    const urls = repeaterUrlsOf([['F', 'substitute']])

    expect(urls.get('F')).toBe('http://pc2:4000/Sm1/SZ')
    expect(urls.get('F>Sp1')).toBe('http://pc2:4000/Sp1/SP1')
    expect(urls.get('F>Sp2')).toBe('http://pc2:4000/Sp2/SP1')
  })

  it('gives the default when the main signal has no code for its aspect', () => {
    const urls = repeaterUrlsOf([['Tm1', 'substitute']])

    expect(urls.has('Tm1')).toBe(false)
    expect(urls.get('Tm1>Sp3')).toBe('http://pc2:4000/Sp3/SP1')
  })

  it('leaves out a repeater without a code', () => {
    const config = {
      url: CONFIG.url,
      signals: {
        F: {
          ...CONFIG.signals.F,
          repeaters: { Sp1: { codes: { S2: 'SP2' } }, Sp2: { default: 7 } }
        }
      }
    } as unknown as SemaforConfig

    expect([...semaforUrls(config, signalState(), TOPOLOGY).keys()]).toEqual([
      'F'
    ])
  })
})

describe('fetchSemaforConfig', () => {
  it('returns the mapping the server sends', async () => {
    const fetchFn = vi.fn(async (_url: string) => Response.json(CONFIG))

    expect(await fetchSemaforConfig(fetchFn)).toEqual(CONFIG)
    expect(fetchFn).toHaveBeenCalledWith(SEMAFOR_CONFIG_URL)
  })

  it.each([
    ['a failing status', async () => new Response('', { status: 404 })],
    ['no signals', async () => Response.json({ url: 'http://pc2:4000' })],
    [
      'no answer',
      async () => {
        throw new Error('offline')
      }
    ]
  ])('returns undefined for %s', async (_name, fetchFn) => {
    expect(await fetchSemaforConfig(fetchFn)).toBeUndefined()
  })
})

describe('connectSemafor', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function createFakeSrk() {
    let state = signalState()
    const listeners = new Set<() => void>()
    return {
      topology: TOPOLOGY as never,
      getState: () => state as never,
      subscribe: (listener: () => void) => {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
      show: (...args: Parameters<typeof signalState>) => {
        state = signalState(...args)
        listeners.forEach(listener => listener())
      },
      listenerCount: () => listeners.size
    }
  }

  const createSend = () => vi.fn(async (_url: string) => new Response('ok'))
  const sentUrls = (send: ReturnType<typeof createSend>) =>
    send.mock.calls.map(([url]) => url)

  it('sends all signals first, then only the codes that change', async () => {
    const srk = createFakeSrk()
    const send = createSend()
    const routeSet: Shown = [
      ['F', 'proceed'],
      ['C', 'proceed']
    ]

    connectSemafor(srk, async () => CONFIG, send)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3))
    srk.show(routeSet)
    srk.show(routeSet, [1])
    srk.show([], [1])
    // Still locked: the same aspect again gets the route's codes again.
    srk.show(routeSet, [1])

    expect(sentUrls(send)).toEqual([
      'http://pc2:4000/Sm1/S1',
      'http://pc2:4000/Sm3/S1',
      'http://pc2:4000/Tm1/MS1',
      'http://pc2:4000/Sm1/S11',
      'http://pc2:4000/Sm3/S2',
      'http://pc2:4000/Sm1/S1',
      'http://pc2:4000/Sm3/S1',
      'http://pc2:4000/Sm1/S11',
      'http://pc2:4000/Sm3/S2'
    ])
  })

  it('sends a repeater with its main signal, only when its code changes', async () => {
    const srk = createFakeSrk()
    const send = createSend()

    connectSemafor(srk, async () => REPEATER_CONFIG, send)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(5))
    srk.show([['F', 'proceed']], [0])
    // Substitute: Sp1 goes back to its default, Sp2 keeps it and is not resent.
    srk.show([['F', 'substitute']])

    expect(sentUrls(send)).toEqual([
      'http://pc2:4000/Sm1/S1',
      'http://pc2:4000/Sp1/SP1',
      'http://pc2:4000/Sp2/SP1',
      'http://pc2:4000/Tm1/MS1',
      'http://pc2:4000/Sp3/SP1',
      'http://pc2:4000/Sm1/S2',
      'http://pc2:4000/Sp1/SP2',
      'http://pc2:4000/Sm1/SZ',
      'http://pc2:4000/Sp1/SP1'
    ])
  })

  it('sends nothing without a mapping', async () => {
    const srk = createFakeSrk()
    const send = createSend()
    const loadConfig = vi.fn(async () => undefined)

    connectSemafor(srk, loadConfig, send)
    await vi.waitFor(() => expect(loadConfig).toHaveBeenCalled())
    srk.show([['F', 'proceed']])

    expect(send).not.toHaveBeenCalled()
    expect(srk.listenerCount()).toBe(0)
  })

  it('does not start once stopped before the mapping arrives', async () => {
    const srk = createFakeSrk()
    const send = createSend()

    const stop = connectSemafor(srk, async () => CONFIG, send)
    stop()
    await Promise.resolve()

    expect(send).not.toHaveBeenCalled()
    expect(srk.listenerCount()).toBe(0)
  })

  it('logs a failed request', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const send = vi.fn(async (_url: string): Promise<Response> => {
      throw new Error('offline')
    })

    connectSemafor(createFakeSrk(), async () => CONFIG, send)

    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith(
        'SemafoR: http://pc2:4000/Sm1/S1 did not answer'
      )
    )
  })
})
