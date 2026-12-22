// 1 to maxLength characters (as counted by an input's maxLength), not blank, no control characters.
export function isValidLabel(
  value: unknown,
  maxLength: number
): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxLength &&
    value.trim() !== '' &&
    !/\p{Cc}/u.test(value)
  )
}
