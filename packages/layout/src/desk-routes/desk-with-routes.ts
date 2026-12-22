import { deskFromText } from '../desk-layout/desk-file.ts'
import type { DeskLayout } from '../desk-layout/desk-layout.ts'
import {
  emptyRoutes,
  parseDeskRoutes,
  ROUTES_VERSION,
  type DeskRoutes,
  type DeskRoutesFile
} from './desk-routes.ts'

// The desk file carries the routes recorded on it in an optional `routes` list, next to the desk fields.
export type DeskWithRoutesResult =
  | { ok: true; layout: DeskLayout; routes: DeskRoutes }
  | { ok: false; errors: string[] }

// Without routes the text is the same as a plain desk file.
export function deskWithRoutesToText(
  layout: DeskLayout,
  routes: DeskRoutes
): string {
  const file =
    routes.routes.length > 0 ? { ...layout, routes: routes.routes } : layout
  return `${JSON.stringify(file, null, 2)}\n`
}

// The desk is read first; a file with routes that break the rules is rejected as a whole, so the
// current desk stays as it was. A file without `routes` has none.
export function deskWithRoutesFromText(text: string): DeskWithRoutesResult {
  const desk = deskFromText(text)
  if (!desk.ok) {
    return desk
  }
  // deskFromText has parsed this text already, so it is JSON here.
  const { routes } = JSON.parse(text) as { routes?: DeskRoutesFile['routes'] }
  if (routes === undefined) {
    return { ok: true, layout: desk.layout, routes: emptyRoutes() }
  }
  try {
    const parsed = parseDeskRoutes(
      { version: ROUTES_VERSION, routes },
      desk.layout
    )
    return parsed.ok
      ? { ok: true, layout: desk.layout, routes: parsed.routes }
      : parsed
  } catch {
    return {
      ok: false,
      errors: [
        'The routes are not valid: fields are missing or of the wrong type.'
      ]
    }
  }
}

// A desk file picked from disk; a file that cannot be read becomes an error too.
export async function deskWithRoutesFromFile(
  file: Pick<Blob, 'text'>
): Promise<DeskWithRoutesResult> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { ok: false, errors: ['The file could not be read.'] }
  }
  return deskWithRoutesFromText(text)
}
