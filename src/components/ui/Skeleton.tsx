import type { HTMLAttributes } from 'react'

export function Skeleton({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={`tm-shimmer rounded-md bg-surface-alt ${className}`}
      {...rest}
    />
  )
}
