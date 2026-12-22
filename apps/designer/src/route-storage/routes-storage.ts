import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import type {
  DeskRoutes,
  RoutesParseResult
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import {
  routesFromText,
  routesToText
} from '@pulpit/layout/desk-routes/routes-file.ts'
import type { DeskStorage } from '../desk-file/desk-storage.ts'

export const ROUTES_STORAGE_KEY = 'pulpit.designer.routes'

// undefined when no routes were saved yet. The stored value is never removed here,
// so an unreadable copy stays until new routes replace it.
export function loadRoutes(
  storage: DeskStorage,
  layout: DeskLayout
): RoutesParseResult | undefined {
  let text: string | null
  try {
    text = storage.getItem(ROUTES_STORAGE_KEY)
  } catch {
    return {
      ok: false,
      errors: ['The browser does not allow reading saved data.']
    }
  }
  return text === null ? undefined : routesFromText(text, layout)
}

// false when the browser refused to store the routes (e.g. storage disabled or full).
export function saveRoutes(storage: DeskStorage, routes: DeskRoutes): boolean {
  try {
    storage.setItem(ROUTES_STORAGE_KEY, routesToText(routes))
    return true
  } catch {
    return false
  }
}
