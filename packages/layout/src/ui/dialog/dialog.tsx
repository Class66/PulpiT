import {
  useEffect,
  useId,
  useRef,
  type ReactElement,
  type ReactNode
} from 'react'
import styles from './dialog.module.css'

type DialogProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Dialog({
  title,
  onClose,
  children
}: DialogProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedBackdrop = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      // The dialog has no padding, so only the backdrop targets it. A drag that starts
      // inside and ends outside also clicks the dialog, hence the check of the press.
      onPointerDown={event => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={event => {
        if (pressedBackdrop.current && event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className={styles.body}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}

// Buttons at the bottom of a dialog, aligned right.
export function DialogActions({
  children
}: {
  children: ReactNode
}): ReactElement {
  return <div className={styles.actions}>{children}</div>
}
