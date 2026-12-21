import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { deskToText } from '@pulpit/layout/desk-layout/desk-file.ts'
import {
  DESK_STORAGE_KEY,
  loadDesk,
  saveDesk,
  type DeskStorage
} from './desk-storage.ts'

const DESK = placeTile(createDesk(5, 2), { column: 4, row: 1 }, 'bumperTop')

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

describe('loadDesk', () => {
  it('finds nothing when no desk was saved', () => {
    expect(loadDesk(fakeStorage().storage)).toBeUndefined()
  })

  it('reads a saved desk', () => {
    const { storage } = fakeStorage({ [DESK_STORAGE_KEY]: deskToText(DESK) })
    expect(loadDesk(storage)).toEqual({ ok: true, layout: DESK })
  })

  it('reports an unreadable desk and keeps the stored value', () => {
    const { storage, values } = fakeStorage({ [DESK_STORAGE_KEY]: '{broken' })
    expect(loadDesk(storage)).toEqual({
      ok: false,
      errors: ['This is not a JSON file.']
    })
    expect(values.get(DESK_STORAGE_KEY)).toBe('{broken')
  })

  it('reports a browser that does not allow reading', () => {
    expect(loadDesk(BROKEN)).toEqual({
      ok: false,
      errors: ['The browser does not allow reading saved data.']
    })
  })
})

describe('saveDesk', () => {
  it('stores the desk under its key, so loadDesk reads it back', () => {
    const { storage, values } = fakeStorage()
    expect(saveDesk(storage, DESK)).toBe(true)
    expect(values.get(DESK_STORAGE_KEY)).toBe(deskToText(DESK))
    expect(loadDesk(storage)).toEqual({ ok: true, layout: DESK })
  })

  it('replaces an unreadable desk', () => {
    const { storage } = fakeStorage({ [DESK_STORAGE_KEY]: '{broken' })
    saveDesk(storage, DESK)
    expect(loadDesk(storage)).toEqual({ ok: true, layout: DESK })
  })

  it('returns false when the browser refuses to store', () => {
    expect(saveDesk(BROKEN, DESK)).toBe(false)
  })
})
