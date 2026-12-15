// Spreadsheet-style label of a 0-based column: 0 → A, 25 → Z, 26 → AA, 702 → AAA.
export function columnLabel(index: number): string {
  let label = ''
  let rest = index + 1
  while (rest > 0) {
    const letter = (rest - 1) % 26
    label = String.fromCharCode(65 + letter) + label
    rest = Math.floor((rest - 1) / 26)
  }
  return label
}
