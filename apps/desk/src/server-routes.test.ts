import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  emptyRoutes,
  type DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routesToText } from '@pulpit/layout/desk-routes/routes-file.ts'
import { fetchServerRoutes, ROUTES_URL } from './server-routes.ts'

const DESK = placeTile(
  createDesk(3, 2),
  { column: 0, row: 0 },
  'horizontalSignalMainBottomLeft'
)
const ROUTES: DeskRoutes = {
  version: 1,
  routes: [
    {
      name: 'A',
      kind: 'train',
      tiles: [
        { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'green' } }
      ]
    }
  ]
}

function respond(body: string, status = 200) {
  return async (url: string) => {
    expect(url).toBe(ROUTES_URL)
    return new Response(body, { status })
  }
}

describe('fetchServerRoutes', () => {
  it('returns the routes the server sends', async () => {
    const result = await fetchServerRoutes(DESK, respond(routesToText(ROUTES)))
    expect(result).toEqual({ ok: true, routes: ROUTES })
  })

  it('returns an empty list when the file is missing (404)', async () => {
    const body = JSON.stringify({ error: 'Routes file not found: x.json' })
    const result = await fetchServerRoutes(DESK, respond(body, 404))
    expect(result).toEqual({ ok: true, routes: emptyRoutes() })
  })

  it('shows the error the server sends', async () => {
    const body = JSON.stringify({ error: 'Invalid routes file: boom' })
    const result = await fetchServerRoutes(DESK, respond(body, 500))
    expect(result).toEqual({
      ok: false,
      errors: ['Invalid routes file: boom']
    })
  })

  it('falls back to the status when the error is not JSON', async () => {
    const result = await fetchServerRoutes(DESK, respond('Bad gateway', 502))
    expect(result).toEqual({
      ok: false,
      errors: ['The server answered with status 502.']
    })
  })

  it('rejects text that is not a routes file', async () => {
    const result = await fetchServerRoutes(DESK, respond('not json'))
    expect(result).toEqual({ ok: false, errors: ['This is not a JSON file.'] })
  })

  it('rejects routes that do not fit the desk', async () => {
    const other = createDesk(3, 2)
    const result = await fetchServerRoutes(other, respond(routesToText(ROUTES)))
    expect(result).toEqual({
      ok: false,
      errors: ['routes[0].tiles[0]: no tile at (0, 0)']
    })
  })

  it('reports a server that does not answer', async () => {
    const result = await fetchServerRoutes(DESK, async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(result).toEqual({
      ok: false,
      errors: ['The server did not answer.']
    })
  })
})
