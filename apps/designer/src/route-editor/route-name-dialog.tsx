import { useState, type ReactElement } from 'react'
import {
  isRouteNameTaken,
  isValidRouteName,
  MAX_ROUTE_NAME_LENGTH,
  type DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { Dialog, DialogActions } from '@pulpit/layout/ui/dialog/dialog.tsx'
import { TextField } from '@pulpit/layout/ui/text-field/text-field.tsx'
import styles from './route-name-dialog.module.css'

type RouteNameDialogProps = {
  routes: DeskRoutes
  // A route that does not start at a signal cannot be saved, only discarded.
  hasStartSignal: boolean
  onSave: (name: string) => void
  onDiscard: () => void
  // Back to recording.
  onCancel: () => void
}

// The message under the field, or undefined when the name can be used.
function nameProblem(routes: DeskRoutes, name: string): string | undefined {
  if (!isValidRouteName(name)) {
    return `1 to ${MAX_ROUTE_NAME_LENGTH} characters, not blank`
  }
  return isRouteNameTaken(routes, name)
    ? 'A route with this name already exists'
    : undefined
}

export function RouteNameDialog({
  routes,
  hasStartSignal,
  onSave,
  onDiscard,
  onCancel
}: RouteNameDialogProps): ReactElement {
  const [name, setName] = useState('')
  const problem = nameProblem(routes, name)
  const canSave = hasStartSignal && problem === undefined

  return (
    <Dialog title="Name the route" onClose={onCancel}>
      <form
        className={styles.form}
        onSubmit={event => {
          event.preventDefault()
          if (canSave) {
            onSave(name)
          }
        }}
      >
        <TextField
          label="Name"
          value={name}
          maxLength={MAX_ROUTE_NAME_LENGTH}
          hint={
            hasStartSignal ? problem : 'The route does not start at a signal'
          }
          onChange={setName}
        />
        <DialogActions>
          <Button variant="danger" onClick={onDiscard}>
            Discard
          </Button>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!canSave}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
