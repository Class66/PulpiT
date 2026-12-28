import type { SrkTopology } from '../srk/srk-topology.ts'
import { readServerError } from '../server-desk.ts'

export const TURNOUTS_URL = '/api/turnouts'
export const SERVER_CONFIG_URL = '/api/config'

// The z21 turnout behind a desk turnout.
export type TurnoutDrive = {
  address: number
  // Whether a click on the desk throws it; otherwise only a locked route does.
  throwsOnClick: boolean
}

export type TurnoutSetup = {
  // By the cell key of the desk turnout.
  drives: ReadonlyMap<string, TurnoutDrive>
  // What is wrong in the files; the rest works.
  problems: readonly string[]
}

type Fetch = (url: string) => Promise<Response>

const FILE = 'turnout.json'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function failure(problem: string): TurnoutSetup {
  return { drives: new Map(), problems: [problem] }
}

// The entries of turnout.json: by the symbol of a desk turnout, the z21 address out of those the server
// drives. An invalid entry is left out, as are all the entries that share an address.
export function parseTurnoutDrives(
  file: unknown,
  turnouts: SrkTopology['turnouts'],
  addresses: readonly number[]
): TurnoutSetup {
  if (!isRecord(file) || !isRecord(file.turnouts)) {
    return failure(`${FILE}: it has no "turnouts" object`)
  }
  const problems: string[] = []
  const found: { symbol: string; key: string; drive: TurnoutDrive }[] = []
  for (const [symbol, entry] of Object.entries(file.turnouts)) {
    const keys = [...turnouts].filter(([, name]) => name === symbol)
    if (keys.length !== 1) {
      problems.push(
        keys.length === 0
          ? `${FILE}: there is no turnout ${symbol} on the desk`
          : `${FILE}: more than one turnout is marked ${symbol}`
      )
      continue
    }
    const { z21, throwsOnClick = true } = isRecord(entry) ? entry : {}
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
    found.push({
      symbol,
      key: keys[0][0],
      drive: { address: z21, throwsOnClick }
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
  turnouts: SrkTopology['turnouts'],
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
    return addresses.length === 0
      ? failure(`${FILE}: the server did not say which turnouts it drives`)
      : parseTurnoutDrives(file, turnouts, addresses)
  } catch {
    return failure(`${FILE}: the server did not answer`)
  }
}
