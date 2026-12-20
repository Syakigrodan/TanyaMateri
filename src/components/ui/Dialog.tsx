"use client"

import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: React.ReactNode
  footer?: React.ReactNode
  icon?: React.ReactNode
  tone?: 'default' | 'danger'
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  icon,
  tone = 'default',
}: DialogProps) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    // Focus the panel (not the first input) so we don't hijack typing/caret on re-renders.
    const t = window.setTimeout(() => {
      panelRef.current?.focus()
    }, 0)
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
      }
      if (e.key === 'Tab') {
        const root = panelRef.current
        if (!root) return
        const focusable = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute('disabled'))
        if (focusable.length === 0) {
          e.preventDefault()
          root.focus()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (e.shiftKey) {
          if (active === first || active === root) {
            e.preventDefault(); last.focus()
          }
        } else {
          if (active === last) {
            e.preventDefault(); first.focus()
          }
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [open])

  if (!open) return null

  const iconWrap =
    tone === 'danger'
      ? 'bg-[var(--danger)]/10 text-[var(--danger)] border-[var(--danger)]/20'
      : 'bg-accent-soft text-accent border-accent/20'

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-8 sm:p-6 sm:pt-12" role="presentation">
      <button
        type="button"
        aria-label="Tutup dialog"
        className="tm-dialog-overlay absolute inset-0 bg-ink/20 backdrop-blur-[1px]"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="tm-dialog-panel relative flex w-full max-w-[480px] max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow)] outline-none"
      >
        <div className="flex shrink-0 items-start gap-4 pr-8">
          {icon && (
            <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${iconWrap}`}>
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-xl font-bold tracking-tight text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-2 text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
        </div>

        {children && <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">{children}</div>}
        {footer && <div className="mt-6 flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-alt hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
