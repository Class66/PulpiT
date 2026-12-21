import { describe, expect, it } from 'vitest'
import {
  createDesk,
  placeTile,
  setSymbol,
  type DeskLayout
} from './desk-layout.ts'
import { checkDeskRules } from './desk-rules.ts'
import type { TilePresetName } from '../tile-presets/tile-presets.ts'

type Entry = [
  column: number,
  row: number,
  preset: TilePresetName,
  symbol?: string
]

function desk(entries: Entry[]) {
  let layout = createDesk(8, 5)
  for (const [column, row, preset, symbol] of entries) {
    layout = placeTile(layout, { column, row }, preset)
    if (symbol !== undefined) {
      layout = setSymbol(layout, { column, row }, symbol)
    }
  }
  return layout
}

const SIGNAL: TilePresetName = 'horizontalSignalMainTopLeft'
const GREEN: TilePresetName = 'horizontalButtonGreenTopRight'

// The errors about a tile without a green button beside it, whatever else is wrong with the desk.
function neighbourErrors(layout: DeskLayout): string[] {
  return checkDeskRules(layout).filter(error =>
    error.includes('needs a tile with a green button')
  )
}

describe('checkDeskRules', () => {
  it('accepts an empty desk', () => {
    expect(checkDeskRules(createDesk(3, 3))).toEqual([])
  })

  describe('main signal on a horizontal route', () => {
    it('accepts a green button on either side', () => {
      expect(
        checkDeskRules(
          desk([
            [1, 1, SIGNAL, 'S1'],
            [0, 1, GREEN, 'A']
          ])
        )
      ).toEqual([])
      expect(
        checkDeskRules(
          desk([
            [1, 1, SIGNAL, 'S1'],
            [2, 1, GREEN, 'A']
          ])
        )
      ).toEqual([])
    })

    it('accepts the off variants of the routes', () => {
      const layout = desk([
        [1, 1, 'horizontalOffSignalMainTopLeft', 'S1'],
        [2, 1, 'horizontalOffButtonGreenTopRight', 'A']
      ])
      expect(checkDeskRules(layout)).toEqual([])
    })

    it('rejects a signal with no neighbour, and names the cell', () => {
      expect(checkDeskRules(desk([[1, 1, SIGNAL, 'S1']]))).toEqual([
        'B2: a main signal needs a tile with a green button on the same route to its left or right'
      ])
    })

    it('rejects a signal at the edge of the desk', () => {
      expect(checkDeskRules(desk([[0, 0, SIGNAL, 'S1']]))).toHaveLength(1)
    })

    it('rejects a green button on a vertical route beside it, or above it', () => {
      const beside = desk([
        [1, 1, SIGNAL, 'S1'],
        [2, 1, 'verticalButtonGreenTopRight', 'A']
      ])
      const above = desk([
        [1, 1, SIGNAL, 'S1'],
        [1, 0, GREEN, 'A']
      ])
      expect(checkDeskRules(beside)).toHaveLength(1)
      expect(checkDeskRules(above)).toHaveLength(1)
    })

    it('rejects a white button beside it', () => {
      const layout = desk([
        [1, 1, SIGNAL, 'S1'],
        [2, 1, 'horizontalButtonWhiteTopRight']
      ])
      expect(neighbourErrors(layout)).toHaveLength(2)
    })
  })

  describe('white button', () => {
    it('accepts one next to a green button along a horizontal route', () => {
      const layout = desk([
        [1, 1, 'horizontalButtonWhiteTopLeft'],
        [2, 1, GREEN]
      ])
      expect(neighbourErrors(layout)).toEqual([])
    })

    it('accepts one next to a green button along a vertical route', () => {
      const layout = desk([
        [1, 1, 'verticalButtonWhiteTopLeft'],
        [1, 2, 'verticalButtonGreenTopRight']
      ])
      expect(neighbourErrors(layout)).toEqual([])
    })

    it('rejects a vertical one without a green button above or below', () => {
      const layout = desk([
        [1, 1, 'verticalButtonWhiteTopLeft'],
        [2, 1, GREEN]
      ])
      expect(neighbourErrors(layout)).toEqual([
        'B2: a white button needs a tile with a green button on the same route above or below it'
      ])
    })

    describe('symbol', () => {
      // Signal at B1 with its green button A1 (symbol A); the white button has a green one beside it.
      const base: Entry[] = [
        [1, 0, SIGNAL, 'S1'],
        [0, 0, GREEN, 'A'],
        [0, 2, GREEN, 'W']
      ]
      const withWhite = (symbol: string | undefined) =>
        checkDeskRules(
          desk([...base, [1, 2, 'horizontalButtonWhiteTopLeft', symbol]])
        )

      it('is the symbol of the green button of a signal + m, Am for A', () => {
        expect(withWhite('Am')).toEqual([])
      })

      it('accepts any signal: Bm for B', () => {
        const layout = desk([
          [1, 0, SIGNAL, 'S1'],
          [0, 0, GREEN, 'B'],
          [0, 2, GREEN, 'W'],
          [1, 2, 'horizontalButtonWhiteTopLeft', 'Bm']
        ])
        expect(checkDeskRules(layout)).toEqual([])
      })

      it('rejects a white button without a symbol, or without the m', () => {
        for (const symbol of [undefined, 'A', 'm']) {
          expect(withWhite(symbol)).toHaveLength(1)
        }
      })

      it('rejects a symbol that no signal green button has', () => {
        expect(withWhite('Bm')).toEqual([
          'B3: Bm has no green button with the symbol B next to a main signal'
        ])
      })

      it('matches the case exactly', () => {
        for (const symbol of ['AM', 'am']) {
          expect(withWhite(symbol)).toHaveLength(1)
        }
      })

      it('does not take the symbol of a shunting signal or of a green button without a signal', () => {
        const layout = desk([
          [0, 0, GREEN, 'A'],
          [4, 3, 'horizontalSignalShuntingTopLeft', 'Tm1'],
          [0, 2, GREEN, 'W1'],
          [1, 2, 'horizontalButtonWhiteTopLeft', 'Am'],
          [0, 3, GREEN, 'W2'],
          [1, 3, 'horizontalButtonWhiteTopLeft', 'Tm1m']
        ])
        expect(checkDeskRules(layout)).toEqual([
          'B3: Am has no green button with the symbol A next to a main signal',
          'B4: Tm1m has no green button with the symbol Tm1 next to a main signal'
        ])
      })
    })
  })

  describe('substitute signal buttons', () => {
    // Signal at B1 with its green button A1 (symbol A).
    const base: Entry[] = [
      [1, 0, SIGNAL, 'S1'],
      [0, 0, GREEN, 'A']
    ]
    const withSubstitute = (symbol: string | undefined, entries = base) =>
      checkDeskRules(
        desk([
          ...entries,
          [3, 2, 'buttonSignalSubstitute', symbol],
          [4, 2, 'counter']
        ])
      )

    it('accepts the symbol of the green button of a signal', () => {
      expect(withSubstitute('SzA')).toEqual([])
    })

    it('rejects a substitute button without a symbol', () => {
      expect(withSubstitute(undefined)).toHaveLength(1)
    })

    it('rejects Sz alone and a symbol without the Sz prefix', () => {
      for (const symbol of ['Sz', 'A', 'sza']) {
        expect(withSubstitute(symbol)).toHaveLength(1)
      }
    })

    it('rejects a symbol that no signal green button has', () => {
      expect(withSubstitute('SzB')).toEqual([
        'D3: SzB has no green button with the symbol B next to a main signal'
      ])
    })

    it('matches symbols exactly: Sza does not match A', () => {
      expect(withSubstitute('Sza')).toHaveLength(1)
    })

    it('rejects a green button that has no main signal beside it', () => {
      expect(withSubstitute('SzA', [[0, 0, GREEN, 'A']])).toHaveLength(1)
    })

    it('does not take a white button', () => {
      const entries: Entry[] = [
        [1, 0, SIGNAL, 'S1'],
        [0, 0, GREEN],
        [0, 2, 'horizontalButtonWhiteTopLeft', 'B'],
        [1, 2, GREEN]
      ]
      expect(withSubstitute('SzB', entries)).toContain(
        'D3: SzB has no green button with the symbol B next to a main signal'
      )
    })

    it('does not take the symbol of a shunting signal', () => {
      const entries: Entry[] = [
        [1, 0, 'horizontalSignalShuntingTopLeft', 'Tm1']
      ]
      expect(withSubstitute('SzTm1', entries)).toEqual([
        'D3: SzTm1 has no green button with the symbol Tm1 next to a main signal'
      ])
    })

    it('needs exactly one counter per substitute button', () => {
      const substitutes: Entry[] = [
        ...base,
        [3, 2, 'buttonSignalSubstitute', 'SzA'],
        [3, 3, 'buttonSignalSubstitute', 'SzA']
      ]
      expect(checkDeskRules(desk(substitutes))).toHaveLength(1)
      expect(
        checkDeskRules(desk([...substitutes, [4, 2, 'counter']]))
      ).toHaveLength(1)
      expect(
        checkDeskRules(
          desk([...substitutes, [4, 2, 'counter'], [4, 3, 'counter']])
        )
      ).toEqual([])
      expect(
        checkDeskRules(
          desk([
            ...substitutes,
            [4, 2, 'counter'],
            [4, 3, 'counter'],
            [4, 4, 'counter']
          ])
        )
      ).toHaveLength(1)
    })

    it('does not look at counters without a substitute button', () => {
      expect(
        checkDeskRules(
          desk([
            [4, 2, 'counter'],
            [4, 3, 'counter']
          ])
        )
      ).toEqual([])
    })
  })

  describe('release buttons', () => {
    const SHUNTING: TilePresetName = 'horizontalSignalShuntingTopLeft'
    const base: Entry[] = [
      [1, 0, SIGNAL, 'S1'],
      [0, 0, GREEN, 'A']
    ]
    const withRelease = (symbol: string | undefined, entries: Entry[] = base) =>
      checkDeskRules(desk([...entries, [5, 2, 'buttonRelease', symbol]]))

    it('matches the symbol of a shunting signal tile, Ztm1 for Tm1', () => {
      const entries: Entry[] = [[1, 0, SHUNTING, 'Tm1']]
      expect(withRelease('Ztm1', entries)).toEqual([])
      expect(withRelease('Ztm2', entries)).toEqual([
        "F3: a release button needs the symbol Z + the symbol of a shunting signal or of a signal's green button, with its first letter in lower case, e.g. Ztm1 for Tm1 or Za for A"
      ])
    })

    it('accepts a diagonal shunting signal tile', () => {
      const entries: Entry[] = [
        [1, 0, 'diagonalTopLeftSignalShuntingBottomLeft', 'Tm2']
      ]
      expect(withRelease('Ztm2', entries)).toEqual([])
    })

    it('matches the symbol of a signal green button, Za for A', () => {
      expect(withRelease('Za')).toEqual([])
      expect(withRelease('Zb')).toHaveLength(1)
    })

    it('accepts both kinds at once', () => {
      const entries: Entry[] = [...base, [4, 3, SHUNTING, 'Tm1']]
      expect(
        checkDeskRules(
          desk([
            ...entries,
            [5, 2, 'buttonRelease', 'Za'],
            [6, 2, 'buttonRelease', 'Ztm1']
          ])
        )
      ).toEqual([])
    })

    it('matches the case exactly', () => {
      const entries: Entry[] = [...base, [4, 3, SHUNTING, 'Tm1']]
      for (const symbol of ['ZA', 'ZTm1', 'Zb']) {
        expect(withRelease(symbol, entries)).toHaveLength(1)
      }
      // A symbol that does not start with a capital has no release symbol.
      const lower: Entry[] = [[1, 0, SHUNTING, 'tm1']]
      expect(withRelease('Ztm1', lower)).toHaveLength(1)
      expect(withRelease('ZTm1', lower)).toHaveLength(1)
    })

    it('rejects a release button without a symbol', () => {
      expect(withRelease(undefined)).toHaveLength(1)
    })

    it('does not take a green button without a main signal, or a white button', () => {
      const entries: Entry[] = [
        [0, 0, GREEN, 'A'],
        [0, 2, 'horizontalButtonWhiteTopLeft', 'B'],
        [1, 2, GREEN]
      ]
      const releaseErrors = (symbol: string) =>
        withRelease(symbol, entries).filter(error =>
          error.includes('a release button')
        )
      expect(releaseErrors('Za')).toHaveLength(1)
      expect(releaseErrors('Zb')).toHaveLength(1)
    })
  })

  describe('repeater signals', () => {
    // Signal at B1 with its green button A1 (symbol A).
    const base: Entry[] = [
      [1, 0, SIGNAL, 'S1'],
      [0, 0, GREEN, 'A']
    ]
    const withRepeater = (symbol: string | undefined, entries = base) =>
      checkDeskRules(
        desk([...entries, [3, 2, 'horizontalSignalRepeaterTopLeft', symbol]])
      )

    it('is Sp + the symbol of the green button of a signal, SpA for A', () => {
      expect(withRepeater('SpA')).toEqual([])
    })

    it('accepts the off variant', () => {
      const layout = desk([
        ...base,
        [3, 2, 'horizontalOffSignalRepeaterBottomRight', 'SpA']
      ])
      expect(checkDeskRules(layout)).toEqual([])
    })

    it('rejects a repeater without a symbol, Sp alone, or no Sp prefix', () => {
      expect(withRepeater(undefined)).toEqual([
        "D3: a repeater signal needs the symbol Sp + the symbol of a signal's green button, e.g. SpA"
      ])
      for (const symbol of ['Sp', 'A', 'SzA']) {
        expect(withRepeater(symbol)).toHaveLength(1)
      }
    })

    it('rejects a symbol that no signal green button has', () => {
      expect(withRepeater('SpB')).toEqual([
        'D3: SpB has no green button with the symbol B next to a main signal'
      ])
    })

    it('matches the case exactly', () => {
      for (const symbol of ['spA', 'SPA', 'Spa']) {
        expect(withRepeater(symbol)).toHaveLength(1)
      }
    })

    it('does not take a shunting signal or a green button without a signal', () => {
      const entries: Entry[] = [
        [0, 0, GREEN, 'A'],
        [4, 3, 'horizontalSignalShuntingTopLeft', 'Tm1']
      ]
      expect(withRepeater('SpA', entries)).toEqual([
        'D3: SpA has no green button with the symbol A next to a main signal'
      ])
      expect(withRepeater('SpTm1', entries)).toEqual([
        'D3: SpTm1 has no green button with the symbol Tm1 next to a main signal'
      ])
    })
  })

  describe('required symbols', () => {
    const MESSAGE =
      'this tile needs a symbol; turnouts, buttons, main signals and signals with a button have one'
    const TURNOUT: TilePresetName =
      'horizontalOffDiagonalHorizontalTopLeftOffButtonBlackBottomLeftPlusTopLeft'

    it.each([
      TURNOUT,
      'verticalOffDiagonalVerticalTopLeftOffButtonBlackTopRightPlusVerticalBottomRight',
      GREEN,
      'horizontalSignalShuntingTopLeft',
      'diagonalTopLeftSignalShuntingBottomLeft'
    ] as const)('%s needs a symbol', preset => {
      expect(checkDeskRules(desk([[3, 2, preset]]))).toEqual([`D3: ${MESSAGE}`])
      expect(checkDeskRules(desk([[3, 2, preset, 'X1']]))).toEqual([])
    })

    it.each([SIGNAL, 'horizontalOffSignalMainTopLeft'] as const)(
      '%s (main signal) needs a symbol',
      preset => {
        const withSymbol = (symbol?: string) =>
          checkDeskRules(
            desk([
              [3, 2, preset, symbol],
              [4, 2, GREEN, 'A']
            ])
          )
        expect(withSymbol()).toEqual([`D3: ${MESSAGE}`])
        expect(withSymbol('A')).toEqual([])
      }
    )

    it.each([
      'buttonSignalSubstitute',
      'buttonRelease',
      'horizontalSignalRepeaterTopLeft'
    ] as const)('%s reports a missing symbol once, by its own rule', preset => {
      const errors = checkDeskRules(desk([[3, 2, preset]])).filter(error =>
        error.startsWith('D3')
      )
      expect(errors).toHaveLength(1)
      expect(errors[0]).not.toContain(MESSAGE)
    })

    it('a white button reports a missing symbol once, by its own rule', () => {
      const layout = desk([
        [0, 2, GREEN, 'W'],
        [1, 2, 'horizontalButtonWhiteTopLeft']
      ])
      expect(checkDeskRules(layout)).toEqual([
        "B3: a white button needs the symbol of a signal's green button + m, e.g. Am for A"
      ])
    })

    it('does not ask for a symbol on routes, main signals, counters or backgrounds', () => {
      const layout = desk([
        [0, 0, 'horizontal'],
        [1, 0, 'diagonalTopLeftOff'],
        [2, 0, 'counter'],
        [3, 0, 'blankGray'],
        [5, 1, SIGNAL, 'S1'],
        [4, 1, GREEN, 'A']
      ])
      expect(checkDeskRules(layout)).toEqual([])
    })
  })

  describe('unique symbols', () => {
    const MESSAGE =
      'the symbols of signal green buttons and of shunting signals must be unique'

    it('rejects two signal green buttons with the same symbol', () => {
      const layout = desk([
        [1, 0, SIGNAL, 'S1'],
        [0, 0, GREEN, 'A'],
        [1, 2, SIGNAL, 'S1'],
        [0, 2, GREEN, 'A']
      ])
      expect(checkDeskRules(layout)).toEqual([
        `A1, A3: the symbol A is used more than once; ${MESSAGE}`
      ])
    })

    it('rejects a shunting signal with the symbol of a signal green button', () => {
      const layout = desk([
        [1, 0, SIGNAL, 'S1'],
        [0, 0, GREEN, 'A'],
        [4, 3, 'horizontalSignalShuntingTopLeft', 'A']
      ])
      expect(checkDeskRules(layout)).toEqual([
        `A1, E4: the symbol A is used more than once; ${MESSAGE}`
      ])
    })

    it('accepts different symbols, and repeats outside these tiles', () => {
      const layout = desk([
        [1, 0, SIGNAL, 'S1'],
        [0, 0, GREEN, 'A'],
        [4, 3, 'horizontalSignalShuntingTopLeft', 'Tm1'],
        [5, 3, 'horizontalSignalShuntingTopLeft', 'Tm2'],
        [6, 3, 'horizontal', 'A'],
        [7, 3, 'horizontal', 'A'],
        [0, 4, GREEN, 'A'],
        [1, 4, 'horizontalButtonWhiteTopLeft', 'Am']
      ])
      expect(checkDeskRules(layout)).toEqual([])
    })
  })

  it('lists errors by row, then column', () => {
    const errors = checkDeskRules(
      desk([
        [1, 2, SIGNAL, 'S1'],
        [3, 0, SIGNAL, 'S1']
      ])
    )
    expect(errors.map(error => error.slice(0, 2))).toEqual(['D1', 'B3'])
  })
})
