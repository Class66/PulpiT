import type { ReactElement } from 'react'
import { Button } from '@pulpit/layout/ui/button/button.tsx'
import { Popover } from '@pulpit/layout/ui/popover/popover.tsx'

type HeaderMenuProps = {
  anchor: HTMLElement
  // "column C" or "row 3".
  name: string
  // The last column or row cannot be deleted.
  canDelete: boolean
  onDelete: () => void
  onClose: () => void
}

// What can be done with a whole column or row of the desk.
export function HeaderMenu({
  anchor,
  name,
  canDelete,
  onDelete,
  onClose
}: HeaderMenuProps): ReactElement {
  return (
    <Popover label={`Menu of ${name}`} anchor={anchor} onClose={onClose}>
      <Button
        size="small"
        disabled={!canDelete}
        title={canDelete ? undefined : 'A desk keeps at least one'}
        onClick={onDelete}
      >
        Delete {name}
      </Button>
    </Popover>
  )
}
