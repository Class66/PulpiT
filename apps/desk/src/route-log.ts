import type { Srk } from '@pulpit/layout/srk/srk-engine.ts'

type Log = (message: string) => void

// Writes to the console which route has just locked and which has been released.
// Returns the function that stops it.
export function connectRouteLog(
  srk: Pick<Srk, 'getState' | 'subscribe' | 'topology'>,
  log: Log = message => console.log(message)
): () => void {
  // Routes locked before connecting are not news.
  let previous = srk.getState().lockedRoutes

  function logChanges(): void {
    const current = srk.getState().lockedRoutes
    if (current === previous) {
      return
    }
    for (const index of current) {
      if (!previous.has(index)) {
        log(`Route locked: ${srk.topology.routes[index].name}`)
      }
    }
    for (const index of previous) {
      if (!current.has(index)) {
        log(`Route released: ${srk.topology.routes[index].name}`)
      }
    }
    previous = current
  }

  return srk.subscribe(logChanges)
}
