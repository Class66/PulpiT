import type { ComponentProps, ReactElement } from 'react'
import styles from './button.module.css'

type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & {
  variant?: 'primary' | 'secondary'
}

// type defaults to "button", so a button inside a form submits only when asked to.
export function Button({
  variant = 'secondary',
  type = 'button',
  ...props
}: ButtonProps): ReactElement {
  const className =
    variant === 'primary' ? `${styles.button} ${styles.primary}` : styles.button
  return <button type={type} className={className} {...props} />
}
