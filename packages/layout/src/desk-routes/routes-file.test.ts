import { describe, expect, it } from 'vitest'
import { createDesk, placeTile } from '../desk-layout/desk-layout.ts'
import { addRoute, emptyRoutes } from './desk-routes.ts'
import {
  ROUTES_FILE_NAME,
  routesFromText,
  routesToText
} from './routes-file.ts'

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

describe('routesToText', () => {
  it('writes readable JSON ending with a new line', () => {
    const text = routesToText(ROUTES)
    expect(text).toContain('\n  "version": 1,\n')
    expect(text.endsWith('}\n')).toBe(true)
  })

  it('names the file desk-routes.json', () => {
    expect(ROUTES_FILE_NAME).toBe('desk-routes.json')
  })
})

describe('routesFromText', () => {
  it('reads back what routesToText wrote', () => {
    expect(routesFromText(routesToText(ROUTES), DESK)).toEqual({
      ok: true,
      routes: ROUTES
    })
  })

  it.each(['', 'not json', '{"version": 1,'])(
    'rejects text that is not JSON: %j',
    text => {
      expect(routesFromText(text, DESK)).toEqual({
        ok: false,
        errors: ['This is not a JSON file.']
      })
    }
  )

  it.each([
    'null',
    '{}',
    '[]',
    '{"version":1}',
    '{"version":1,"routes":{}}',
    '{"version":1,"routes":[null]}',
    '{"version":1,"routes":[{"name":"A","kind":"train"}]}'
  ])('rejects JSON that is not a routes file: %s', text => {
    expect(routesFromText(text, DESK)).toEqual({
      ok: false,
      errors: [
        'This is not a routes file: fields are missing or of the wrong type.'
      ]
    })
  })

  it('passes on the errors of routes that break the rules', () => {
    const text = JSON.stringify({ version: 2, routes: [] })
    expect(routesFromText(text, DESK)).toEqual({
      ok: false,
      errors: ['version: expected 1, got 2']
    })
  })
})
