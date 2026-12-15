'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

export type ToastTone = 'neutral' | 'accent' | 'success' | 'danger' | 'warn'

type ToastEntry = { id: number; message: string; tone: ToastTone }

type ToastContextValue = {
  show: (message: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

const toneClasses: Record<ToastTone, string> = {
  neutral: 'border-border bg-surface text-ink',
  accent: 'border-accent bg-accent-soft text-accent',
  success: 'border-[var(--success)] bg-surface text-[var(--success)]',
  danger: 'border-[var(--danger)] bg-surface text-[var(--danger)]',
  warn: 'border-[var(--warn)] bg-surface text-[var(--warn)]',
}

const toneIcons: Record<ToastTone, LucideIcon> = {
  neutral: Info,
  accent: Info,
  success: CheckCircle2,
  danger: AlertCircle,
  warn: AlertTriangle,
}

const toastStyles = `@keyframes tm-toast-in{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:translateX(0)}}@media (prefers-reduced-motion:reduce){[data-tm-toast]{animation:none!important}}`

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const [mounted, setMounted] = useState(false)
  const sequence = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    setMounted(true)
    const active = timers.current
    return () => {
      active.forEach((timer) => clearTimeout(timer))
      active.clear()
    }
  }, [])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const show = useCallback(
    (message: string, tone: ToastTone = 'neutral') => {
      const id = ++sequence.current
      setToasts((current) => [...current, { id, message, tone }])
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), 3500),
      )
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {mounted &&
        createPortal(
          <>
            <style dangerouslySetInnerHTML={{ __html: toastStyles }} />
            <div
              role="region"
              aria-label="Notifikasi"
              aria-live="polite"
              className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
            >
              {toasts.map((toast) => {
                const Glyph = toneIcons[toast.tone]
                return (
                  <div
                    key={toast.id}
                    data-tm-toast
                    style={{ animation: 'tm-toast-in var(--dur-base) var(--ease-out) both' }}
                    className={`pointer-events-auto flex items-start gap-2 rounded-md border px-3 py-2.5 shadow-md ${toneClasses[toast.tone]}`}
                  >
                    <Glyph size={18} strokeWidth={1.8} className="mt-px shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-sm leading-snug">{toast.message}</span>
                    <button
                      type="button"
                      onClick={() => dismiss(toast.id)}
                      aria-label="Tutup notifikasi"
                      className="shrink-0 text-muted transition-colors duration-150 hover:text-ink"
                    >
                      <X size={16} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          </>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
