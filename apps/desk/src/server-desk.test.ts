import { describe, expect, it } from 'vitest'
import { deskToText } from '@pulpit/layout/desk-layout/desk-file.ts'
import { createDesk } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { fetchServerDesk, LAYOUT_URL } from './server-desk.ts'

const DESK = createDesk(3, 2)

function respond(body: string, status = 200) {
  return async (url: string) => {
    expect(url).toBe(LAYOUT_URL)
    return new Response(body, { status })
  }
}

describe('fetchServerDesk', () => {
  it('returns the desk the server sends', async () => {
    const result = await fetchServerDesk(respond(deskToText(DESK)))
    expect(result).toEqual({ ok: true, layout: DESK })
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
