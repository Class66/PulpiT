import { Fragment, useEffect, useRef, useState, type ReactElement } from 'react'
import styles from './dropdown-menu.module.css'

export type MenuItem = {
  label: string
  onSelect: () => void
  disabled?: boolean
  separatorBefore?: boolean
}

type DropdownMenuProps = {
  label: string
  items: readonly MenuItem[]
}

// The trigger inherits the text colour, so it fits a dark bar and a light page alike.
export function DropdownMenu({
  label,
  items
}: DropdownMenuProps): ReactElement {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // Esc and a press outside the menu close it.
  useEffect(() => {
    if (!open) {
      return
    }
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div ref={menuRef} className={styles.menu}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        {label} ▾
      </button>
      {open && (
        <ul className={styles.items} role="menu">
          {items.map(item => (
            <Fragment key={item.label}>
              {item.separatorBefore && (
                <li className={styles.separator} role="separator" />
              )}
              <li role="none">
                <button
                  type="button"
                  role="menuitem"
                  className={styles.item}
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false)
                    item.onSelect()
                  }}
                >
                  {item.label}
                </button>
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </div>
  )
}
