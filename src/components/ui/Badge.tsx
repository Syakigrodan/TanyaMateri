import type { HTMLAttributes } from 'react'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'danger' | 'warn'
export type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }

const tones: Record<BadgeTone, string> = {
  neutral: 'border-border bg-surface-alt text-muted',
  accent: 'border-accent bg-accent-soft text-accent',
  success: 'border-[var(--success)] bg-surface text-[var(--success)]',
  danger: 'border-[var(--danger)] bg-surface text-[var(--danger)]',
  warn: 'border-[var(--warn)] bg-surface text-[var(--warn)]',
}

export function Badge({ tone = 'neutral', className = '', children, ...rest }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}
