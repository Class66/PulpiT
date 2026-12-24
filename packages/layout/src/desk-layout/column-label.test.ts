import { describe, expect, it } from 'vitest'
import { cellLabel, columnLabel } from './column-label.ts'

describe('columnLabel', () => {
  it.each([
    [0, 'A'],
    [1, 'B'],
    [25, 'Z'],
    [26, 'AA'],
    [27, 'AB'],
    [51, 'AZ'],
    [52, 'BA'],
    [74, 'BW'],
    [99, 'CV'],
    [701, 'ZZ'],
    [702, 'AAA'],
    [703, 'AAB']
  ])('labels column %i as %s', (index, label) => {
    expect(columnLabel(index)).toBe(label)
  })
})

describe('cellLabel', () => {
  it('joins the column label and the 1-based row', () => {
    expect(cellLabel({ column: 0, row: 0 })).toBe('A1')
    expect(cellLabel({ column: 2, row: 3 })).toBe('C4')
    expect(cellLabel({ column: 26, row: 24 })).toBe('AA25')
  })
})
