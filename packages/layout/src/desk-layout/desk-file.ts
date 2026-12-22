import {
  parseDeskLayout,
  type DeskLayout,
  type DeskLayoutFile,
  type ParseResult
} from './desk-layout.ts'

export const DESK_FILE_NAME = 'desk-layout.json'
// For the file picker.
export const DESK_FILE_ACCEPT = '.json,application/json'

export function deskToText(layout: DeskLayout): string {
  return `${JSON.stringify(layout, null, 2)}\n`
}

// Field types are not checked, but a file of the wrong shape (e.g. no tiles) makes
// parseDeskLayout throw; both that and text that is not JSON become errors to show.
export function deskFromText(text: string): ParseResult {
  let file: DeskLayoutFile
  try {
    file = JSON.parse(text) as DeskLayoutFile
  } catch {
    return { ok: false, errors: ['This is not a JSON file.'] }
  }
  try {
    return parseDeskLayout(file)
  } catch {
    return {
      ok: false,
      errors: [
        'This is not a desk layout: fields are missing or of the wrong type.'
      ]
    }
  }
}
