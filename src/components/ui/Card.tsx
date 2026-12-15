import type { HTMLAttributes } from 'react'

type DivProps = HTMLAttributes<HTMLDivElement>

export function Card({ className = '', children, ...rest }: DivProps) {
  return (
    <div
      className={`rounded-lg border border-border bg-surface shadow-sm ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = '', children, ...rest }: DivProps) {
  return (
    <div
      className={`flex flex-col gap-1 border-b border-border px-5 py-4 ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardTitle({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={`font-display text-lg font-semibold text-ink ${className}`} {...rest}>
      {children}
    </h3>
  )
}

export function CardBody({ className = '', children, ...rest }: DivProps) {
  return (
    <div className={`px-5 py-4 text-ink ${className}`} {...rest}>
      {children}
    </div>
  )
}
