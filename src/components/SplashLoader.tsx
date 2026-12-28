'use client'

import { useEffect, useState } from 'react'
import { SplashOverlay } from '@/components/SplashOverlay'

/**
 * Initial page-load splash (refresh / direct open).
 * Rendered non-portal in the root layout so it is visible on the very first paint
 * and fades out after a short hold. If a leave/login transition already showed an
 * overlay, the layout script sets html[data-skip-splash="1"] before hydration and
 * CSS hides this initial splash immediately (no double splash).
 */
export function SplashLoader() {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const root = document.documentElement
    if (root.dataset.skipSplash === '1') {
      delete root.dataset.skipSplash
      setVisible(false)
      return
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hold = reduced ? 220 : 650
    // allow the first paint to show the splash before fading out
    const t = window.setTimeout(() => setVisible(false), hold)
    return () => window.clearTimeout(t)
  }, [])

  return <SplashOverlay show={visible} portal={false} initial />
}
