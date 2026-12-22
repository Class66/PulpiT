import { deskFromText } from '@pulpit/layout/desk-layout/desk-file.ts'
import type { ParseResult } from '@pulpit/layout/desk-layout/desk-layout.ts'
import { readServerError, type Fetch } from './server-fetch.ts'

export const LAYOUT_URL = '/api/layout'

// The layout comes from a file, so it is validated like a file loaded from disk.
export async function fetchServerDesk(
  fetchFn: Fetch = url => fetch(url)
): Promise<ParseResult> {
  let response: Response
  let text: string
  try {
    response = await fetchFn(LAYOUT_URL)
    if (!response.ok) {
      return { ok: false, errors: [await readServerError(response)] }
    }
    text = await response.text()
  } catch {
    return { ok: false, errors: ['The server did not answer.'] }
  }
  return deskFromText(text)
}
