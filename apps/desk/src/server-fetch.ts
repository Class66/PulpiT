export type Fetch = (url: string) => Promise<Response>

// The server sends { error } with a failing status; anything else is reported by status.
export async function readServerError(response: Response): Promise<string> {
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
