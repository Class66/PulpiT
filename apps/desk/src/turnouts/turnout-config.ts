import type { SrkTopology } from '../srk/srk-topology.ts'
import { readServerError } from '../server-desk.ts'
import type { TurnoutPosition } from './turnout-link.ts'

export const TURNOUTS_URL = '/api/turnouts'
export const TURNOUT_ROUTES_URL = '/api/turnout-routes'
export const SERVER_CONFIG_URL = '/api/config'

// The z21 turnout behind a desk turnout.
export type TurnoutDrive = {
  address: number
  // Whether a click on the desk throws it; otherwise only a locked route does.
  throwsOnClick: boolean
  // Where the desk shows it on load and where its button sets it.
  defaultPosition: TurnoutPosition
}

// What a locked route sends to one z21 turnout.
export type RouteMove = {
  address: number
  position: TurnoutPosition
}

export type TurnoutSetup = {
  // By the cell key of the desk turnout.
  drives: ReadonlyMap<string, TurnoutDrive>
  // By route name.
  routeMoves: ReadonlyMap<string, readonly RouteMove[]>
  // What is wrong in the files; the rest works.
  problems: readonly string[]
}

type Fetch = (url: string) => Promise<Response>

const FILE = 'turnout.json'
const ROUTES_FILE = 'turnout-routes.json'

const POSITIONS = new Map<unknown, TurnoutPosition>([
  ['straight', 'A'],
  ['diverging', 'B']
])

type DriveSetup = Pick<TurnoutSetup, 'drives' | 'problems'>
type RouteSetup = Pick<TurnoutSetup, 'routeMoves' | 'problems'>
type Desk = Pick<SrkTopology, 'turnouts' | 'routes'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function failure(problem: string): TurnoutSetup {
  return { drives: new Map(), routeMoves: new Map(), problems: [problem] }
}

// The cell keys of the desk turnouts marked with the symbol.
function turnoutKeys(
  turnouts: SrkTopology['turnouts'],
  symbol: string
): string[] {
  return [...turnouts].filter(([, name]) => name === symbol).map(([key]) => key)
}

// The entries of turnout.json: by the symbol of a desk turnout, the z21 address out of those the server
// drives. An invalid entry is left out, as are all the entries that share an address.
export function parseTurnoutDrives(
  file: unknown,
  turnouts: SrkTopology['turnouts'],
  addresses: readonly number[]
): DriveSetup {
  if (!isRecord(file) || !isRecord(file.turnouts)) {
    return failure(`${FILE}: it has no "turnouts" object`)
  }
  const problems: string[] = []
  const found: { symbol: string; key: string; drive: TurnoutDrive }[] = []
  for (const [symbol, entry] of Object.entries(file.turnouts)) {
    const keys = turnoutKeys(turnouts, symbol)
    if (keys.length !== 1) {
      problems.push(
        keys.length === 0
          ? `${FILE}: there is no turnout ${symbol} on the desk`
          : `${FILE}: more than one turnout is marked ${symbol}`
      )
      continue
    }
    const {
      z21,
      throwsOnClick = true,
      default: position = 'straight'
    } = isRecord(entry) ? entry : {}
    const defaultPosition = POSITIONS.get(position)
    if (typeof z21 !== 'number' || !addresses.includes(z21)) {
      problems.push(
        `${FILE}: turnout ${symbol} has no z21 address known to the server (${addresses.join(', ')})`
      )
      continue
    }
    if (typeof throwsOnClick !== 'boolean') {
      problems.push(
        `${FILE}: throwsOnClick of turnout ${symbol} is neither true nor false`
      )
      continue
    }
    if (!defaultPosition) {
      problems.push(
        `${FILE}: the default of turnout ${symbol} is neither straight nor diverging`
      )
      continue
    }
    found.push({
      symbol,
      key: keys[0],
      drive: { address: z21, throwsOnClick, defaultPosition }
    })
  }

  const drives = new Map<string, TurnoutDrive>()
  for (const { symbol, key, drive } of found) {
    const sharing = found.filter(other => other.drive.address === drive.address)
    if (sharing.length === 1) {
      drives.set(key, drive)
    } else if (sharing[0].symbol === symbol) {
      const symbols = sharing.map(other => other.symbol).join(', ')
      problems.push(
        `${FILE}: turnouts ${symbols} share the z21 address ${drive.address}`
      )
    }
  }
  return { drives, problems }
}

// The entries of turnout-routes.json: by route name, the position of each desk turnout the route moves on
// the layout. A turnout that turnout.json does not map, or a position other than straight and diverging, is
// left out, as is a turnout that does not lie on the route (another locked route may hold it) and a route
// the desk cannot lock.
export function parseTurnoutRoutes(
  file: unknown,
  turnouts: SrkTopology['turnouts'],
  drives: TurnoutSetup['drives'],
  routes: SrkTopology['routes']
): RouteSetup {
  const routeMoves = new Map<string, RouteMove[]>()
  if (!isRecord(file) || !isRecord(file.routes)) {
    return {
      routeMoves,
      problems: [`${ROUTES_FILE}: it has no "routes" object`]
    }
  }
  const problems: string[] = []
  for (const [route, entry] of Object.entries(file.routes)) {
    const found = routes.find(({ name }) => name === route)
    if (!found) {
      problems.push(`${ROUTES_FILE}: the desk cannot lock a route ${route}`)
      continue
    }
    if (!isRecord(entry)) {
      problems.push(`${ROUTES_FILE}: route ${route} lists no turnouts`)
      continue
    }
    const moves: RouteMove[] = []
    for (const [symbol, value] of Object.entries(entry)) {
      const keys = turnoutKeys(turnouts, symbol)
      const drive = keys.length === 1 ? drives.get(keys[0]) : undefined
      const position = POSITIONS.get(value)
      if (!drive) {
        problems.push(
          `${ROUTES_FILE}: turnout ${symbol} of route ${route} is not mapped in ${FILE}`
        )
      } else if (!found.keys.includes(keys[0])) {
        problems.push(
          `${ROUTES_FILE}: turnout ${symbol} of route ${route} is not on that route`
        )
      } else if (!position) {
        problems.push(
          `${ROUTES_FILE}: turnout ${symbol} of route ${route} is neither straight nor diverging`
        )
      } else {
        moves.push({ address: drive.address, position })
      }
    }
    routeMoves.set(route, moves)
  }
  return { routeMoves, problems }
}

// No file: no route moves a turnout.
async function fetchRouteMoves(
  desk: Desk,
  drives: TurnoutSetup['drives'],
  fetchFn: Fetch
): Promise<RouteSetup> {
  const none = (problems: string[]): RouteSetup => ({
    routeMoves: new Map(),
    problems
  })
  try {
    const response = await fetchFn(TURNOUT_ROUTES_URL)
    if (response.status === 404) {
      return none([])
    }
    if (!response.ok) {
      return none([await readServerError(response)])
    }
    return parseTurnoutRoutes(
      await response.json(),
      desk.turnouts,
      drives,
      desk.routes
    )
  } catch {
    return none([`${ROUTES_FILE}: the server did not answer`])
  }
}

async function fetchAddresses(fetchFn: Fetch): Promise<number[]> {
  const response = await fetchFn(SERVER_CONFIG_URL)
  const body: unknown = response.ok ? await response.json() : undefined
  const turnouts = isRecord(body) ? body.turnouts : undefined
  return Array.isArray(turnouts)
    ? turnouts.filter(address => typeof address === 'number')
    : []
}

// undefined when the server has no turnout.json: then the desk only simulates its turnouts.
export async function fetchTurnoutSetup(
  desk: Desk,
  fetchFn: Fetch = url => fetch(url)
): Promise<TurnoutSetup | undefined> {
  try {
    const response = await fetchFn(TURNOUTS_URL)
    if (response.status === 404) {
      return undefined
    }
    if (!response.ok) {
      return failure(await readServerError(response))
    }
    const file: unknown = await response.json()
    const addresses = await fetchAddresses(fetchFn)
    if (addresses.length === 0) {
      return failure(`${FILE}: the server did not say which turnouts it drives`)
    }
    const { drives, problems } = parseTurnoutDrives(
      file,
      desk.turnouts,
      addresses
    )
    if (drives.size === 0) {
      return { drives, routeMoves: new Map(), problems }
    }
    const routes = await fetchRouteMoves(desk, drives, fetchFn)
    return {
      drives,
      routeMoves: routes.routeMoves,
      problems: [...problems, ...routes.problems]
    }
  } catch {
    return failure(`${FILE}: the server did not answer`)
  }
}
