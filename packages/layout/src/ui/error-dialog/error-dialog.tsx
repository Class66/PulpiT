import type { ReactElement } from 'react'
import { Button } from '../button/button.tsx'
import { Dialog, DialogActions } from '../dialog/dialog.tsx'
import { ErrorList } from '../error-list/error-list.tsx'

type ErrorDialogProps = {
  title: string
  errors: readonly string[]
  onClose: () => void
}

// A list of errors the user can only acknowledge, e.g. why a file was not loaded.
export function ErrorDialog({
  title,
  errors,
  onClose
}: ErrorDialogProps): ReactElement {
  return (
    <Dialog title={title} onClose={onClose}>
      <ErrorList errors={errors} />
      <DialogActions>
        <Button variant="primary" onClick={onClose}>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  )
}
