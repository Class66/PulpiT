import { deskFromText } from '@pulpit/layout/desk-layout/desk-file.ts'
import type { ParseResult } from '@pulpit/layout/desk-layout/desk-layout.ts'

export const LAYOUT_URL = '/api/layout'

type Fetch = (url: string) => Promise<Response>

// The server sends { error } with a failing status; anything else is reported by status.
async function readServerError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
    ) {
      return body.error
    }
  } catch {
    // Not JSON: fall through to the status.
  }
  return `The server answered with status ${response.status}.`
}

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
