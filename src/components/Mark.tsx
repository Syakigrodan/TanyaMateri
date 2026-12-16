import { useId } from 'react'

type Props = { size?: number; className?: string; id?: string }

export function Mark({ size = 38, className, id }: Props) {
  // Logo C1: ink #111111, cream #F3EEE3, burnt orange #D9541E; 3 cream lines.
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const h = Math.round(size * (44 / 38))
  const clipId = `${id || `tm-${reactId}`}-bub`
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 38 44"
      aria-hidden="true"
      className={className}
      style={{ flex: 'none', display: 'block' }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M4 4 H34 V30 Q34 34 30 34 H13 L7 40 V34 H8 Q4 34 4 30 Z" />
        </clipPath>
      </defs>
      <path
        d="M4 4 H34 V30 Q34 34 30 34 H13 L7 40 V34 H8 Q4 34 4 30 Z"
        fill="#111111"
      />
      <g clipPath={`url(#${clipId})`}>
        <rect x="4" y="4" width="30" height="30" fill="#111111" />
        <path d="M4 34 L34 4 L34 34 Z" fill="#D9541E" />
        <path d="M4 34 L34 4 L34 12 L12 34 Z" fill="#111111" />
        <g stroke="#F3EEE3" strokeWidth="2.4" strokeLinecap="round">
          <line x1="11" y1="13" x2="27" y2="13" />
          <line x1="11" y1="19" x2="23" y2="19" />
          <line x1="11" y1="25" x2="18" y2="25" />
        </g>
      </g>
      <path
        d="M4 4 H34 V30 Q34 34 30 34 H13 L7 40 V34 H8 Q4 34 4 30 Z"
        fill="none"
        stroke="#D9541E"
        strokeWidth="1.2"
      />
    </svg>
  )
}

export function Logo({ size = 40, href }: { size?: number; href?: string }) {
  const inner = (
    <span
      className="inline-flex shrink-0 items-center whitespace-nowrap font-display font-bold leading-none text-ink"
      style={{
        gap: Math.max(8, Math.round(size * 0.25)),
        fontSize: Math.max(17, Math.round(size * 0.52)),
      }}
    >
      <Mark size={size} />
      <span>TanyaMateri</span>
    </span>
  )
  if (href) {
    return (
      <a href={href} className="inline-flex text-inherit no-underline">
        {inner}
      </a>
    )
  }
  return inner
}
