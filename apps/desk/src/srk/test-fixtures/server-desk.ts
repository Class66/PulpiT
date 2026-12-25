import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { DeskLayout } from '@pulpit/layout/desk-layout/desk-layout.ts'
import type { DeskRoutes } from '@pulpit/layout/desk-routes/desk-routes.ts'
import { deskWithRoutesFromText } from '@pulpit/layout/desk-routes/desk-with-routes.ts'

// For tests: desk-layout.json here is a copy of apps/server/data/desk-layout.json from when the SRK
// module was written, so that the tests do not change with the desk.
export function serverDesk(): { layout: DeskLayout; routes: DeskRoutes } {
  const file = fileURLToPath(new URL('./desk-layout.json', import.meta.url))
  const result = deskWithRoutesFromText(readFileSync(file, 'utf8'))
  if (!result.ok) {
    throw new Error(result.errors.join('\n'))
  }
  return result
}
