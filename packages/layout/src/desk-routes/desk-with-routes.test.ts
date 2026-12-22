import { describe, expect, it } from 'vitest'
import { deskToText } from '../desk-layout/desk-file.ts'
import { createDesk, placeTile } from '../desk-layout/desk-layout.ts'
import { addRoute, emptyRoutes } from './desk-routes.ts'
import {
  deskWithRoutesFromFile,
  deskWithRoutesFromText,
  deskWithRoutesToText
} from './desk-with-routes.ts'

const DESK = placeTile(
  createDesk(3, 2),
  { column: 0, row: 0 },
  'horizontalSignalMainBottomLeft'
)
const ROUTES = addRoute(emptyRoutes(), {
  name: 'A - Tm1',
  kind: 'train',
  tiles: [
    { column: 0, row: 0, signal: { layer: 'signalMain', aspect: 'green' } }
  ]
})

describe('deskWithRoutesToText', () => {
  it('is a plain desk file when there are no routes', () => {
    expect(deskWithRoutesToText(DESK, emptyRoutes())).toBe(deskToText(DESK))
  })

  it('adds the routes after the desk fields', () => {
    const text = deskWithRoutesToText(DESK, ROUTES)
    const file = JSON.parse(text) as Record<string, unknown>
    expect(Object.keys(file).at(-1)).toBe('routes')
    expect(file.routes).toEqual(ROUTES.routes)
    expect(text.endsWith('}\n')).toBe(true)
  })
})

describe('deskWithRoutesFromText', () => {
  it('reads back the desk and the routes it wrote', () => {
    expect(deskWithRoutesFromText(deskWithRoutesToText(DESK, ROUTES))).toEqual({
      ok: true,
      layout: DESK,
      routes: ROUTES
    })
  })

  it('gives no routes for a file without the field', () => {
    expect(deskWithRoutesFromText(deskToText(DESK))).toEqual({
      ok: true,
      layout: DESK,
      routes: emptyRoutes()
    })
  })

  it('accepts an empty list', () => {
    const file = { ...DESK, routes: [] }
    expect(deskWithRoutesFromText(JSON.stringify(file))).toEqual({
      ok: true,
      layout: DESK,
      routes: emptyRoutes()
    })
  })

  it.each(['', 'not json', '{"version": 1,'])(
    'rejects text that is not JSON: %j',
    text => {
      expect(deskWithRoutesFromText(text)).toEqual({
        ok: false,
        errors: ['This is not a JSON file.']
      })
    }
  )

  it('passes on the errors of the desk', () => {
    const file = { ...DESK, version: 2, routes: ROUTES.routes }
    const result = deskWithRoutesFromText(JSON.stringify(file))
    expect(result).toEqual({
      ok: false,
      errors: ['version: expected 1, got 2']
    })
  })

  it('rejects the whole file when a route breaks the rules', () => {
    const route = { ...ROUTES.routes[0], tiles: [{ column: 2, row: 1 }] }
    const file = { ...DESK, routes: [route] }
    const result = deskWithRoutesFromText(JSON.stringify(file))
    expect(result.ok).toBe(false)
    expect(result.ok ? [] : result.errors[0]).toMatch(
      /^routes\[0\]\.tiles\[0\]:/
    )
  })

  it.each([
    '{"routes":{}}',
    '{"routes":[null]}',
    '{"routes":[{"name":"A","kind":"train"}]}'
  ])('rejects routes of the wrong shape: %s', extra => {
    const file = JSON.stringify(DESK).replace(/}$/, `,${extra.slice(1)}`)
    expect(deskWithRoutesFromText(file)).toEqual({
      ok: false,
      errors: [
        'The routes are not valid: fields are missing or of the wrong type.'
      ]
    })
  })
})

describe('deskWithRoutesFromFile', () => {
  it('reads the desk and the routes in a file', async () => {
    const file = { text: async () => deskWithRoutesToText(DESK, ROUTES) }
    expect(await deskWithRoutesFromFile(file)).toEqual({
      ok: true,
      layout: DESK,
      routes: ROUTES
    })
  })

  it('reports a file that cannot be read', async () => {
    const file = {
      text: async (): Promise<string> => {
        throw new Error('gone')
      }
    }
    expect(await deskWithRoutesFromFile(file)).toEqual({
      ok: false,
      errors: ['The file could not be read.']
    })
  })
})
