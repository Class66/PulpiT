import { describe, expect, it } from 'vitest'
import { columnLabel } from './column-label.ts'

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
