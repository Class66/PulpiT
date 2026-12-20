import type { ComponentProps, ReactElement } from 'react'
import styles from './header-button.module.css'

type HeaderButtonProps = Omit<ComponentProps<'button'>, 'className' | 'type'>

// Fills a grid header cell and takes its text colour, so it fits the dark headers.
export function HeaderButton(props: HeaderButtonProps): ReactElement {
  return <button type="button" className={styles.button} {...props} />
}
