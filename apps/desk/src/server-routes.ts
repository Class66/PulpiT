import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import {
  emptyRoutes,
  type RoutesParseResult
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { routesFromText } from '@pulpit/layout/desk-routes/routes-file.ts'
import { readServerError, type Fetch } from './server-fetch.ts'

export const ROUTES_URL = '/api/routes'

// The routes come from a file, so they are validated against the desk like a file loaded from disk.
// A missing file (404) means no routes recorded yet: an empty list, not an error.
export async function fetchServerRoutes(
  layout: DeskLayout,
  fetchFn: Fetch = url => fetch(url)
): Promise<RoutesParseResult> {
  let response: Response
  let text: string
  try {
    response = await fetchFn(ROUTES_URL)
    if (response.status === 404) {
      return { ok: true, routes: emptyRoutes() }
    }
    if (!response.ok) {
      return { ok: false, errors: [await readServerError(response)] }
    }
    text = await response.text()
  } catch {
    return { ok: false, errors: ['The server did not answer.'] }
  }
  return routesFromText(text, layout)
}
