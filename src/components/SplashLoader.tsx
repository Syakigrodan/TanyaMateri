'use client'

import { useEffect, useState } from 'react'
import { Mark } from '@/components/Mark'

export function SplashLoader() {
  const [show, setShow] = useState(true)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const fadeDelay = reduced ? 160 : 720
    const unmountDelay = reduced ? 240 : 1080

    const t1 = window.setTimeout(() => setShow(false), fadeDelay)
    const t2 = window.setTimeout(() => setGone(true), unmountDelay)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [])

  if (gone) return null

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-bg px-6 text-ink transition-all duration-300 ease-[var(--ease-out)] ${
        show ? 'pointer-events-auto opacity-100 scale-100' : 'pointer-events-none opacity-0 scale-[0.985]'
      }`}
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
            Menyiapkan meja belajarmu...
          </p>
        </div>

        <div className="h-1.5 w-44 overflow-hidden rounded-full bg-surface-alt">
          <div className="tm-splash-bar h-full w-1/2 rounded-full bg-accent" />
        </div>
      </div>
    </div>
  )
}
