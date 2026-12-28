'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Mark } from '@/components/Mark'

export function SplashOverlay({
  show,
  message = 'Menyiapkan meja belajarmu...',
  portal = true,
  initial = false,
}: {
  show: boolean
  message?: string
  portal?: boolean
  /** Mark as the initial page-load splash (can be hidden via html[data-skip-splash]) */
  initial?: boolean
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const node = (
    <div
      aria-hidden={!show}
      aria-busy={show}
      data-splash-initial={initial ? '1' : undefined}
      className={`fixed inset-0 z-[200] flex min-h-[100dvh] w-full flex-col items-center justify-center bg-bg px-6 text-ink transition-[opacity,transform] duration-[420ms] ease-[var(--ease-out)] ${
        show ? 'pointer-events-auto opacity-100 scale-100' : 'pointer-events-none opacity-0 scale-[0.985]'
      } ${initial ? 'tm-splash-initial' : ''}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,var(--accent-soft)_0%,transparent_42%),radial-gradient(circle_at_80%_80%,var(--surface-alt)_0%,transparent_45%)] opacity-60" />

      <div className="relative flex flex-col items-center gap-4 text-center">
        <div className="tm-splash-mark flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-surface shadow-md">
          <Mark size={52} />
        </div>

        <div className="tm-splash-copy space-y-1">
          <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            TanyaMateri
          </p>
          <p className="text-xs font-medium tracking-wide text-muted">
            {message}
          </p>
        </div>

        <div className="h-1.5 w-44 overflow-hidden rounded-full bg-surface-alt">
          <div className="tm-splash-bar h-full w-1/2 rounded-full bg-accent" />
        </div>
      </div>
    </div>
  )

  // Portal overlays mount after hydration to avoid SSR mismatch;
  // the initial splash (portal=false) renders inline on first paint.
  if (portal) return mounted ? createPortal(node, document.body) : null

  return node
}
