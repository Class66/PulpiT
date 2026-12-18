import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode
} from 'react'
import styles from './popover.module.css'

type PopoverProps = {
  label: string
  // The popover opens beside this element.
  anchor: HTMLElement
  onClose: () => void
  children: ReactNode
}

// Closes on Esc, a press outside, and when the page scrolls or resizes under it.
export function Popover({
  label,
  anchor,
  onClose,
  children
}: PopoverProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)

  // Right of the anchor, or left of it without room; always inside the window.
  useLayoutEffect(() => {
    const popover = ref.current
    if (!popover) {
      return
    }
    const target = anchor.getBoundingClientRect()
    const { width, height } = popover.getBoundingClientRect()
    const fitsRight = target.right + width <= window.innerWidth
    const left = fitsRight ? target.right : target.left - width
    popover.style.left = `${Math.max(0, left)}px`
    popover.style.top = `${Math.max(0, Math.min(target.top, window.innerHeight - height))}px`
    popover.focus()
  }, [anchor])

  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (
        !(event.target instanceof Node) ||
        !ref.current?.contains(event.target)
      ) {
        onClose()
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('scroll', closeOutside, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('scroll', closeOutside, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      className={styles.popover}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
    >
      {children}
    </div>
  )
}
