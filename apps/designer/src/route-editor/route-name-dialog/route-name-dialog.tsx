import { useState, type ReactElement } from 'react'
import {
  MAX_ROUTE_NAME_LENGTH,
  type DeskRoutes
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { Dialog, DialogActions } from '@pulpit/layout/ui/dialog/dialog.tsx'
import { TextField } from '@pulpit/layout/ui/text-field/text-field.tsx'
import { routeNameProblem } from '../route-name/route-name-problem.ts'
import styles from './route-name-dialog.module.css'

type RouteNameDialogProps = {
  title: string
  routes: DeskRoutes
  // The name of the route being renamed: the first value, and the route may keep it.
  currentName?: string
  // A reason the route cannot be saved (shown under the field), e.g. no start signal.
  blockedReason?: string
  onSave: (name: string) => void
  // Shown only when given: drops what is being named.
  onDiscard?: () => void
  // Back to what the dialog was opened from.
  onCancel: () => void
}

// Asks for the name of a route: a new one (when recording ends) or a new name of a recorded one.
export function RouteNameDialog({
  title,
  routes,
  currentName,
  blockedReason,
  onSave,
  onDiscard,
  onCancel
}: RouteNameDialogProps): ReactElement {
  const [name, setName] = useState(currentName ?? '')
  const problem = routeNameProblem(routes, name, currentName)
  const canSave = blockedReason === undefined && problem === undefined

  return (
    <Dialog title={title} onClose={onCancel}>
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
          hint={blockedReason ?? problem}
          onChange={setName}
        />
        <DialogActions>
          {onDiscard && (
            <Button variant="danger" onClick={onDiscard}>
              Discard
            </Button>
          )}
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!canSave}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
