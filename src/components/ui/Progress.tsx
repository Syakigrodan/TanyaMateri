export type ProgressProps = {
  value?: number
  max?: number
  label?: string
  ring?: boolean
  indeterminate?: boolean
  className?: string
}

export function Progress({
  value = 0,
  max = 100,
  label,
  ring = false,
  indeterminate = false,
  className = '',
}: ProgressProps) {
  const safeMax = max > 0 ? max : 100
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100))
  const a11y = indeterminate
    ? ({
        role: 'progressbar' as const,
        'aria-label': label ?? 'Progres',
        'aria-busy': true,
      })
    : ({
        role: 'progressbar' as const,
        'aria-label': label ?? 'Progres',
        'aria-valuemin': 0,
        'aria-valuemax': safeMax,
        'aria-valuenow': Math.min(safeMax, Math.max(0, value)),
      })

  if (ring) {
    const radius = 18
    const circumference = 2 * Math.PI * radius
    return (
      <div className={`inline-flex flex-col items-center gap-1 ${className}`} {...a11y}>
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          aria-hidden="true"
          className={indeterminate ? 'tm-spin' : '-rotate-90'}
        >
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="var(--surface-alt)"
            strokeWidth="5"
          />
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? circumference * 0.72 : circumference * (1 - pct / 100)}
            style={{
              transition: indeterminate ? 'none' : 'stroke-dashoffset var(--dur-slow) var(--ease-out)',
            }}
          />
        </svg>
        {!indeterminate && <span className="text-sm font-semibold text-ink">{Math.round(pct)}%</span>}
        {label && <span className="text-xs text-muted">{label}</span>}
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`} {...a11y}>
      {label && (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-2 text-muted">
            {indeterminate && (
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" aria-hidden="true" />
            )}
            {label}
          </span>
          {!indeterminate && <span className="font-medium text-ink">{Math.round(pct)}%</span>}
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
        <div
          className={`h-full rounded-full bg-accent ${indeterminate ? 'tm-progress-indeterminate' : 'transition-[width] duration-[var(--dur-slow)] ease-[var(--ease-out)]'}`}
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
