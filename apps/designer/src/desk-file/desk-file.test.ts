import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile,
  setSymbol
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { deskFromText, deskToText } from './desk-file.ts'

const DESK = placeTile(createDesk(4, 3), { column: 1, row: 2 }, 'vertical')

describe('deskToText', () => {
  it('writes readable JSON ending with a new line', () => {
    const text = deskToText(DESK)
    expect(text).toContain('\n  "columns": 4,\n')
    expect(text.endsWith('}\n')).toBe(true)
  })
})

describe('deskFromText', () => {
  it('reads back what deskToText wrote', () => {
    expect(deskFromText(deskToText(DESK))).toEqual({ ok: true, layout: DESK })
  })

  it('reads back a tile symbol', () => {
    const labelled = setSymbol(DESK, { column: 1, row: 2 }, 'Zw12')
    const text = deskToText(labelled)
    expect(text).toContain('"symbol": "Zw12"')
    expect(deskFromText(text)).toEqual({ ok: true, layout: labelled })
  })

  it.each(['', 'not json', '{"version": 1,'])(
    'rejects text that is not JSON: %j',
    text => {
      expect(deskFromText(text)).toEqual({
        ok: false,
        errors: ['This is not a JSON file.']
      })
    }
  )

  it.each(['null', '{}', '[]', '{"version":1,"columns":4,"rows":3}'])(
    'rejects JSON that is not a desk layout: %s',
    text => {
      expect(deskFromText(text)).toEqual({
        ok: false,
        errors: [
          'This is not a desk layout: fields are missing or of the wrong type.'
        ]
      })
    }
  )

  it('passes on the errors of a desk that breaks the rules', () => {
    const text = JSON.stringify({ version: 1, columns: 76, rows: 3, tiles: [] })
    expect(deskFromText(text)).toEqual({
      ok: false,
      errors: ['columns: expected 1 to 75, got 76']
    })
  })
})
