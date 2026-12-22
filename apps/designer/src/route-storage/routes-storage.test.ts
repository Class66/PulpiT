import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  addRoute,
  emptyRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routesToText } from '@pulpit/layout/desk-routes/routes-file.ts'
import type { DeskStorage } from '../desk-file/desk-storage.ts'
import { loadRoutes, ROUTES_STORAGE_KEY, saveRoutes } from './routes-storage.ts'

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

function fakeStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  const storage: DeskStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    }
  }
  return { storage, values }
}

const BROKEN: DeskStorage = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  }
}

describe('loadRoutes', () => {
  it('finds nothing when no routes were saved', () => {
    expect(loadRoutes(fakeStorage().storage, DESK)).toBeUndefined()
  })

  it('reads saved routes', () => {
    const { storage } = fakeStorage({
      [ROUTES_STORAGE_KEY]: routesToText(ROUTES)
    })
    expect(loadRoutes(storage, DESK)).toEqual({ ok: true, routes: ROUTES })
  })

  it('reports unreadable routes and keeps the stored value', () => {
    const { storage, values } = fakeStorage({ [ROUTES_STORAGE_KEY]: '{broken' })
    expect(loadRoutes(storage, DESK)).toEqual({
      ok: false,
      errors: ['This is not a JSON file.']
    })
    expect(values.get(ROUTES_STORAGE_KEY)).toBe('{broken')
  })

  it('rejects routes that do not fit the desk', () => {
    const { storage } = fakeStorage({
      [ROUTES_STORAGE_KEY]: routesToText(ROUTES)
    })
    expect(loadRoutes(storage, createDesk(3, 2))).toMatchObject({ ok: false })
  })

  it('reports a browser that does not allow reading', () => {
    expect(loadRoutes(BROKEN, DESK)).toEqual({
      ok: false,
      errors: ['The browser does not allow reading saved data.']
    })
  })
})

describe('saveRoutes', () => {
  it('stores the routes under their key, so loadRoutes reads them back', () => {
    const { storage, values } = fakeStorage()
    expect(saveRoutes(storage, ROUTES)).toBe(true)
    expect(values.get(ROUTES_STORAGE_KEY)).toBe(routesToText(ROUTES))
    expect(loadRoutes(storage, DESK)).toEqual({ ok: true, routes: ROUTES })
  })

  it('replaces unreadable routes', () => {
    const { storage } = fakeStorage({ [ROUTES_STORAGE_KEY]: '{broken' })
    saveRoutes(storage, ROUTES)
    expect(loadRoutes(storage, DESK)).toEqual({ ok: true, routes: ROUTES })
  })

  it('returns false when the browser refuses to store', () => {
    expect(saveRoutes(BROKEN, ROUTES)).toBe(false)
  })
})
