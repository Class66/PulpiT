import clsx from 'clsx'
import type { ComponentProps, ReactElement } from 'react'
import styles from './header-button.module.css'

type HeaderButtonProps = Omit<
  ComponentProps<'button'>,
  'className' | 'type'
> & {
  // `bare` paints no fill of its own, for a parent that is shaded already.
  variant?: 'glass' | 'bare'
}

// Fills a grid header cell and takes its text colour, so it fits the dark headers.
export function HeaderButton({
  variant = 'glass',
  ...props
}: HeaderButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={clsx(styles.button, variant === 'bare' && styles.bare)}
      {...props}
    />
  )
}
