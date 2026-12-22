import clsx from 'clsx'
import type { ComponentProps, ReactElement } from 'react'
import styles from './button.module.css'

type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'small' | 'medium'
}

// type defaults to "button", so a button inside a form submits only when asked to.
export function Button({
  variant = 'secondary',
  size = 'medium',
  type = 'button',
  ...props
}: ButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={clsx(
        styles.button,
        size === 'small' && styles.small,
        variant === 'primary' && styles.primary,
        variant === 'danger' && styles.danger
      )}
      {...props}
    />
  )
}
