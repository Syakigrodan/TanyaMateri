'use client'

import { useEffect, useState } from 'react'
import { Mark } from '@/components/Mark'

export function SplashLoader() {
  const [show, setShow] = useState(true)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    // Let the first paint happen, then fade out.
    const t1 = window.setTimeout(() => setShow(false), 900)
    const t2 = window.setTimeout(() => setGone(true), 1300)
    return () => { window.clearTimeout(t1); window.clearTimeout(t2) }
  }, [])

  if (gone) return null

  return (
    <div className={`splash ${show ? '' : 'hide'}`} aria-hidden="true">
      <div className="splash-inner">
        <div className="splash-mark">
          <Mark size={64} id="splash" />
        </div>
        <div className="splash-name">TanyaMateri</div>
        <div className="splash-bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  )
}
