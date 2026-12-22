import type { DeskLayout } from '../desk-layout/desk-layout.ts'
import {
  parseDeskRoutes,
  type DeskRoutes,
  type DeskRoutesFile,
  type RoutesParseResult
} from './desk-routes.ts'

export function routesToText(routes: DeskRoutes): string {
  return `${JSON.stringify(routes, null, 2)}\n`
}

// The saved copy of the routes (localStorage). Field types are not checked, but text of the wrong shape
// (e.g. no routes) makes parseDeskRoutes throw; both that and text that is not JSON become errors to show.
export function routesFromText(
  text: string,
  layout: DeskLayout
): RoutesParseResult {
  let file: DeskRoutesFile
  try {
    file = JSON.parse(text) as DeskRoutesFile
  } catch {
    return { ok: false, errors: ['This is not a JSON file.'] }
  }
  try {
    return parseDeskRoutes(file, layout)
  } catch {
    return {
      ok: false,
      errors: ['These are not routes: fields are missing or of the wrong type.']
    }
  }
}
