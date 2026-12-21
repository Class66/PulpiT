import type {
  DeskLayout,
  ParseResult
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  deskFromText,
  deskToText
} from '@pulpit/layout/desk-layout/desk-file.ts'

export const DESK_STORAGE_KEY = 'pulpit.designer.desk'

// localStorage in the browser, a fake in tests.
export type DeskStorage = Pick<Storage, 'getItem' | 'setItem'>

// undefined when no desk was saved yet. The stored value is never removed here,
// so an unreadable desk stays until a new one replaces it.
export function loadDesk(storage: DeskStorage): ParseResult | undefined {
  let text: string | null
  try {
    text = storage.getItem(DESK_STORAGE_KEY)
  } catch {
    return {
      ok: false,
      errors: ['The browser does not allow reading saved data.']
    }
  }
  return text === null ? undefined : deskFromText(text)
}

// false when the browser refused to store the desk (e.g. storage disabled or full).
export function saveDesk(storage: DeskStorage, layout: DeskLayout): boolean {
  try {
    storage.setItem(DESK_STORAGE_KEY, deskToText(layout))
    return true
  } catch {
    return false
  }
}
