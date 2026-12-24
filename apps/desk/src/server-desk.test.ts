import { describe, expect, it } from 'vitest'
import { deskToText } from '@pulpit/layout/desk-layout/desk-file.ts'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  addRoute,
  emptyRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { deskWithRoutesToText } from '@pulpit/layout/desk-routes/desk-with-routes.ts'
import { fetchServerDesk, LAYOUT_URL } from './server-desk.ts'

const DESK = createDesk(3, 2)
const SIGNAL_DESK = placeTile(
  DESK,
  { column: 0, row: 0 },
  'horizontalSignalMainBottomLeft'
)
const ROUTES = addRoute(emptyRoutes(), {
  name: 'A',
  kind: 'train',
  tiles: [
    { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'green' } }
  ]
})

function respond(body: string, status = 200) {
  return async (url: string) => {
    expect(url).toBe(LAYOUT_URL)
    return new Response(body, { status })
  }
}

describe('fetchServerDesk', () => {
  it('returns the desk the server sends', async () => {
    const result = await fetchServerDesk(respond(deskToText(DESK)))
    expect(result).toEqual({ ok: true, layout: DESK, routes: emptyRoutes() })
  })

  it('returns the routes recorded on the desk', async () => {
    const text = deskWithRoutesToText(SIGNAL_DESK, ROUTES)
    const result = await fetchServerDesk(respond(text))
    expect(result).toEqual({ ok: true, layout: SIGNAL_DESK, routes: ROUTES })
  })

  it('rejects a desk whose routes break the rules', async () => {
    const text = deskWithRoutesToText(DESK, ROUTES)
    const result = await fetchServerDesk(respond(text))
    expect(result.ok).toBe(false)
  })

  it('shows the error the server sends', async () => {
    const body = JSON.stringify({ error: 'Layout file not found: x.json' })
    const result = await fetchServerDesk(respond(body, 404))
    expect(result).toEqual({
      ok: false,
      errors: ['Layout file not found: x.json']
    })
  })

  it('falls back to the status when the error is not JSON', async () => {
    const result = await fetchServerDesk(respond('Bad gateway', 502))
    expect(result).toEqual({
      ok: false,
      errors: ['The server answered with status 502.']
    })
  })

  it('falls back to the status when the JSON has no error text', async () => {
    const body = JSON.stringify({ error: 42 })
    const result = await fetchServerDesk(respond(body, 500))
    expect(result).toEqual({
      ok: false,
      errors: ['The server answered with status 500.']
    })
  })

  it('rejects text that is not a desk', async () => {
    const result = await fetchServerDesk(respond('not json'))
    expect(result).toEqual({ ok: false, errors: ['This is not a JSON file.'] })
  })

  it('reports a server that does not answer', async () => {
    const result = await fetchServerDesk(async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(result).toEqual({
      ok: false,
      errors: ['The server did not answer.']
    })
  })
})
