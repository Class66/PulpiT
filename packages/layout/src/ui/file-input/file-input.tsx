import type { ChangeEvent, ReactElement, Ref } from 'react'

type FileInputProps = {
  // Call ref.current.click() to open the file picker.
  ref: Ref<HTMLInputElement>
  accept: string
  onFile: (file: File) => void
}

// A hidden file picker, opened from a button or a menu item elsewhere.
export function FileInput({
  ref,
  accept,
  onFile
}: FileInputProps): ReactElement {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Cleared, so choosing the same file again still fires a change.
    event.target.value = ''
    if (file) {
      onFile(file)
    }
  }

  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      hidden
      onChange={handleChange}
    />
  )
}
