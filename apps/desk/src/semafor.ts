import type { Srk } from '@pulpit/layout/srk/srk-engine.ts'
import type { SrkState } from '@pulpit/layout/srk/srk-state.ts'
import type {
  SrkCommand,
  SrkTopology
} from '@pulpit/layout/srk/srk-topology.ts'

export const SEMAFOR_CONFIG_URL = '/api/semafor'

// What a signal shows, named as in the mapping file; a signal without a command shows stop.
export type SemaforAspect = SrkCommand | 'stop'

// SemafoR codes by aspect.
type AspectCodes = Partial<Record<SemaforAspect, string>>

// A repeater signal (SemafoR type Sp) that follows the code of its main signal.
type SemaforRepeater = {
  // Shown when `codes` does not list the main signal's code (stop included) or the main signal sends none.
  default: string
  // By main signal code: the repeater's code.
  codes?: Record<string, string>
}

type SemaforSignal = {
  semaphore: string
  aspects: AspectCodes
  // By route name: the codes that differ on that route from `aspects`.
  routes?: Record<string, AspectCodes>
  // By SemafoR semaphore name: the repeaters of this signal.
  repeaters?: Record<string, SemaforRepeater>
}

// Sent by the server: SemafoR's address and, by desk signal name, the SemafoR signal and its codes.
export type SemaforConfig = {
  url: string
  signals: Record<string, SemaforSignal>
}

// The parts of the SRK state and topology that decide what goes to SemafoR.
type SignalState = Pick<SrkState, 'shown' | 'lockedRoutes'>
type RouteTopology = Pick<SrkTopology, 'routes'>

type Fetch = (url: string) => Promise<Response>

// undefined when the server has no mapping or does not answer: then nothing goes to SemafoR.
export async function fetchSemaforConfig(
  fetchFn: Fetch = url => fetch(url)
): Promise<SemaforConfig | undefined> {
  try {
    const response = await fetchFn(SEMAFOR_CONFIG_URL)
    if (!response.ok) {
      return undefined
    }
    const config = (await response.json()) as Partial<SemaforConfig> | null
    const hasShape =
      typeof config?.url === 'string' &&
      typeof config.signals === 'object' &&
      config.signals !== null
    return hasShape ? (config as SemaforConfig) : undefined
  } catch {
    return undefined
  }
}

// The locked route the signal is one of the signals of.
function lockedRouteNameOf(
  state: SignalState,
  topology: RouteTopology,
  signal: string
): string | undefined {
  return [...state.lockedRoutes]
    .map(index => topology.routes[index])
    .find(route =>
      route.signals.some(routeSignal => routeSignal.signal === signal)
    )?.name
}

// The SemafoR code of a signal. A real signal shows proceed or shunting only once its route is locked, so all
// signals of a route change together; until then it stays at stop (the desk shows the aspect earlier).
// Substitute needs no route. A route's own code wins over the signal's default.
function signalCode(
  signal: SemaforSignal | undefined,
  name: string,
  state: SignalState,
  topology: RouteTopology
): unknown {
  const shown = state.shown.get(name)
  const route = lockedRouteNameOf(state, topology, name)
  const canFollowDesk = shown === 'substitute' || route !== undefined
  const aspect: SemaforAspect = canFollowDesk ? (shown ?? 'stop') : 'stop'
  const routeCodes = route === undefined ? undefined : signal?.routes?.[route]
  return routeCodes?.[aspect] ?? signal?.aspects?.[aspect]
}

function semaforUrl(config: SemaforConfig, semaphore: string, code: string) {
  return `${config.url}/${encodeURIComponent(semaphore)}/${encodeURIComponent(code)}`
}

// The SemafoR URL for each mapped signal, by signal name, and for each of its repeaters, by
// `<signal>><repeater>`. A signal whose aspect has no code is left out; its repeaters then show their default,
// as they do for every main code their `codes` do not list.
export function semaforUrls(
  config: SemaforConfig,
  state: SignalState,
  topology: RouteTopology
): Map<string, string> {
  const urls = new Map<string, string>()
  for (const [name, signal] of Object.entries(config.signals)) {
    const code = signalCode(signal, name, state, topology)
    const hasCode =
      typeof signal?.semaphore === 'string' && typeof code === 'string'
    if (hasCode) {
      urls.set(name, semaforUrl(config, signal.semaphore, code))
    }
    for (const [repeaterName, repeater] of Object.entries(
      signal?.repeaters ?? {}
    )) {
      const mappedCode: unknown = hasCode ? repeater?.codes?.[code] : undefined
      const repeaterCode =
        typeof mappedCode === 'string' ? mappedCode : repeater?.default
      if (typeof repeaterCode === 'string') {
        urls.set(
          `${name}>${repeaterName}`,
          semaforUrl(config, repeaterName, repeaterCode)
        )
      }
    }
  }
  return urls
}

// Sends what the desk's signals show to SemafoR: all of them first, then every change.
// Returns the function that stops it.
export function connectSemafor(
  srk: Pick<Srk, 'getState' | 'subscribe' | 'topology'>,
  loadConfig: () => Promise<SemaforConfig | undefined> = fetchSemaforConfig,
  send: Fetch = url => fetch(url)
): () => void {
  let isStopped = false
  let unsubscribe: (() => void) | undefined

  function sendTo(url: string): void {
    send(url)
      .then(response => {
        if (!response.ok) {
          console.error(`SemafoR: ${url} answered ${response.status}`)
        }
      })
      .catch(() => console.error(`SemafoR: ${url} did not answer`))
  }

  void loadConfig().then(config => {
    if (isStopped || !config) {
      return
    }
    let previous = new Map<string, string>()
    // Called on every SRK state change (subscribe may already call it); sends only the URLs that changed.
    const sendChanges = () => {
      const urls = semaforUrls(config, srk.getState(), srk.topology)
      for (const [name, url] of urls) {
        if (previous.get(name) !== url) {
          sendTo(url)
        }
      }
      previous = urls
    }
    unsubscribe = srk.subscribe(sendChanges)
    sendChanges()
  })

  return () => {
    isStopped = true
    unsubscribe?.()
  }
}
