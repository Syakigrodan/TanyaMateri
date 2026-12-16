'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function ScrollReveal() {
  const pathname = usePathname()

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    if (els.length === 0) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }

    const revealInView = () => {
      const vh = window.innerHeight || 800
      for (const el of els) {
        const rect = el.getBoundingClientRect()
        if (rect.top < vh * 0.96) {
          el.classList.add('is-in')
        }
      }
    }

    revealInView()

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    )

    els.forEach((el) => {
      if (!el.classList.contains('is-in')) io.observe(el)
    })

    return () => io.disconnect()
  }, [pathname])

  return null
}
