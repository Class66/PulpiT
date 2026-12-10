import { EventEmitter } from 'node:events'
import type { Z21Client } from './z21/client.ts'
import type { Position } from './z21/protocol.ts'

export interface TurnoutState {
  localState: Record<number, Position>
  z21State: Record<number, Position>
}

export interface Turnouts {
  ids: number[]
  getState(): TurnoutState
  set(turnoutNumber: number, branch: boolean): void
  refresh(): void
  stop(done?: () => void): void
  on(event: 'change', listener: (state: TurnoutState) => void): void
}

export interface TurnoutsOptions {
  z21: Pick<Z21Client, 'on' | 'setOutput' | 'requestInfo'>
  ids: number[]
  pulseMs: number
  gapMs: number
}

interface Job {
  turnoutNumber: number
  branch: boolean
}

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

// Turnout state and switching queue. Talks to the z21 only through the injected `z21`
// ({ setOutput, requestInfo, on }). Emits 'change' whenever localState or z21State changes.
export function createTurnouts({
  z21,
  ids,
  pulseMs,
  gapMs
}: TurnoutsOptions): Turnouts {
  const events = new EventEmitter()
  const unknownStates = (): Record<number, Position> =>
    Object.fromEntries(ids.map(id => [id, 'unknown']))
  const localState = unknownStates()
  const z21State = unknownStates()

  // With Q=0 the z21 allows one active output at a time and every activate must be followed by
  // its deactivate (LAN spec 5.2.1), so clicks are queued and driven one after another.
  const pending: Job[] = []
  let current: Job | null = null // output that is powered right now
  let running = false
  let stopping = false

  function getState() {
    return { localState, z21State }
  }

  function emitChange() {
    events.emit('change', getState())
  }

  // Remembers the position reported by the z21.
  z21.on('turnoutInfo', ({ turnoutNumber, position }) => {
    if (ids.includes(turnoutNumber)) {
      z21State[turnoutNumber] = position
      emitChange()
    }
  })

  // Queries the current position of every configured turnout.
  function refresh() {
    ids.forEach(id => z21.requestInfo(id))
  }

  // `branch` - the direction of turnout - left (A) or right (B)
  function set(turnoutNumber: number, branch: boolean) {
    if (!ids.includes(turnoutNumber)) {
      throw new Error('Unknown turnout number')
    }
    if (stopping) {
      return
    }
    localState[turnoutNumber] = branch ? 'B' : 'A'
    emitChange()
    enqueueDebounced(turnoutNumber, branch)
    if (!running) {
      runPending().catch((e: Error) => console.error('Switching:', e.message))
    }
  }

  // Debounce - only the latest click per turnout counts: replace a request that is still waiting and
  // ignore one that repeats the move being driven right now (e.g. a double click).
  function enqueueDebounced(turnoutNumber: number, branch: boolean) {
    const waiting = pending.findIndex(
      job => job.turnoutNumber === turnoutNumber
    )
    if (waiting >= 0) {
      pending.splice(waiting, 1)
    }
    const isAlreadySwitchingToBranch =
      current &&
      current.turnoutNumber === turnoutNumber &&
      current.branch === branch // This switch is currently being set to the requested branch.
    if (!isAlreadySwitchingToBranch) {
      pending.push({ turnoutNumber, branch })
    }
  }

  // Processes the switching queue one by one: sends a pulse to the turnout, waits pulseMs,
  // releases the output and pauses gapMs before the next one.
  // The loop ends when the queue is empty or the server is stopping.
  async function runPending() {
    running = true
    try {
      while (pending.length > 0 && !stopping) {
        const { turnoutNumber, branch } = pending.shift()!
        current = { turnoutNumber, branch }
        z21.setOutput(turnoutNumber, branch, true)
        z21.requestInfo(turnoutNumber)
        await sleep(pulseMs)
        release()
        await sleep(gapMs)
      }
    } finally {
      release()
      running = false
    }
  }

  // Releases the output of the turnout currently being driven (sends a deactivate).
  // If nothing is in progress, sends nothing and calls the optional `done` right away.
  function release(done?: () => void) {
    const job = current
    current = null
    if (job) {
      z21.setOutput(job.turnoutNumber, job.branch, false, done)
    } else if (done) {
      done()
    }
  }

  // With Q=0 the z21 keeps the output powered until the deactivate arrives, so never exit mid-pulse.
  function stop(done?: () => void) {
    stopping = true
    pending.length = 0
    release(done)
  }

  return {
    ids,
    getState,
    set,
    refresh,
    stop,
    on: (event, listener) => {
      events.on(event, listener)
    }
  }
}
