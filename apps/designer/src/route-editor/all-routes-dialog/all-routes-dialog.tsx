import { useState, type ReactElement } from 'react'
import {
  removeRoute,
  renameRoute,
  type DeskRoutes,
  type RouteKind
} from '@pulpit/layout/desk-routes/desk-routes.ts'
import { ActionList } from '@pulpit/layout/ui/action-list/action-list.tsx'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { ConfirmDialog } from '@pulpit/layout/ui/confirm-dialog/confirm-dialog.tsx'
import { Dialog, DialogActions } from '@pulpit/layout/ui/dialog/dialog.tsx'
import { RouteNameDialog } from '../route-name-dialog/route-name-dialog.tsx'

const KIND_LABELS: Record<RouteKind, string> = {
  train: 'Train route',
  shunting: 'Shunting route'
}

type AllRoutesDialogProps = {
  routes: DeskRoutes
  // Closes the dialog and shows the route on the desk.
  onShow: (name: string) => void
  onRoutesChange: (routes: DeskRoutes) => void
  onClose: () => void
}

// The question asked on top of the list, for the route it names.
type Question = { kind: 'rename' | 'delete'; name: string }

// Every recorded route with Show, Rename and Delete. Rename and Delete open over the list.
export function AllRoutesDialog({
  routes,
  onShow,
  onRoutesChange,
  onClose
}: AllRoutesDialogProps): ReactElement {
  const [question, setQuestion] = useState<Question>()
  const closeQuestion = () => setQuestion(undefined)

  return (
    <>
      <Dialog title="All routes" onClose={onClose}>
        <ActionList
          label="Routes"
          items={routes.routes.map(({ name, kind }) => ({
            key: name,
            label: name,
            detail: KIND_LABELS[kind],
            actions: [
              { label: 'Show', onClick: () => onShow(name) },
              {
                label: 'Rename',
                onClick: () => setQuestion({ kind: 'rename', name })
              },
              {
                label: 'Delete',
                variant: 'danger',
                onClick: () => setQuestion({ kind: 'delete', name })
              }
            ]
          }))}
        />
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>
      {question?.kind === 'rename' && (
        <RouteNameDialog
          title="Rename the route"
          routes={routes}
          currentName={question.name}
          onSave={name => {
            closeQuestion()
            onRoutesChange(renameRoute(routes, question.name, name))
          }}
          onCancel={closeQuestion}
        />
      )}
      {question?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete the route?"
          message={`The route "${question.name}" will be deleted.`}
          confirmLabel="Delete"
          onConfirm={() => {
            closeQuestion()
            const next = removeRoute(routes, question.name)
            onRoutesChange(next)
            // Nothing left to list.
            if (next.routes.length === 0) {
              onClose()
            }
          }}
          onCancel={closeQuestion}
        />
      )}
    </>
  )
}
