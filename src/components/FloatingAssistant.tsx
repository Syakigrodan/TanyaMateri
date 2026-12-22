'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { MessageCircle, X, Send } from 'lucide-react'
import { answerAssistant } from '@/lib/assistant'

type Msg = { role: 'user' | 'assistant'; content: string; cta?: { label: string; href: string } }

const QUICK_PROMPTS = [
  'Bisa kuis lebih dari 50 soal?',
  'Cara reset ringkasan/kuis',
  'Format file apa yang didukung?',
  'Cara unggah beberapa file jadi 1 paket',
]

export function FloatingAssistant() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      content:
        'Halo! Aku asisten TanyaMateri. Aku bisa bantu cara pakai aplikasi ini (upload, ringkasan, kuis, flashcard, tutor, progres, reset). Mau tanya apa?',
    },
  ])
  const panelRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (open) {
      // focus input when opened
      const t = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
  }, [messages, open])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function send(text?: string) {
    const q = (text ?? draft).trim()
    if (!q) return
    const res = answerAssistant(q)
    setMessages((m) => [
      ...m,
      { role: 'user', content: q },
      { role: 'assistant', content: res.answer, cta: res.cta },
    ])
    setDraft('')
  }

  return (
    <>
      <button
        type="button"
        aria-label={open ? 'Tutup asisten' : 'Buka asisten bantuan'}
        aria-expanded={open}
        aria-controls="tm-assistant-panel"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-md transition-transform duration-[var(--dur-base)] hover:scale-105 hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-95 md:bottom-6 md:right-6"
      >
        {open ? (
          <X size={22} strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <MessageCircle size={22} strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>

      {/* Panel */}
      <div
        id="tm-assistant-panel"
        ref={panelRef}
        role="dialog"
        aria-label="Asisten TanyaMateri"
        aria-hidden={!open}
        className={`fixed z-40 flex flex-col overflow-hidden border border-border bg-surface shadow-md transition-all duration-[var(--dur-base)] ${
          open
            ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none invisible translate-y-3 scale-95 opacity-0'
        } bottom-0 right-0 h-[min(520px,calc(100vh-5rem))] w-full origin-bottom-right rounded-t-xl md:bottom-[92px] md:right-6 md:h-[min(480px,calc(100vh-7.5rem))] md:w-[360px] md:rounded-xl`}
        style={{ transitionTimingFunction: 'var(--ease-out)' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border bg-surface-alt/60 px-4 py-3">
          <div>
            <p className="font-display text-[17px] font-semibold leading-tight text-ink">
              Asisten TanyaMateri
            </p>
            <p className="mt-0.5 text-xs text-muted">Bantuan & panduan penggunaan aplikasi</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup panel asisten"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-alt hover:text-ink"
          >
            <X size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-accent text-white'
                    : 'border border-border bg-bg text-ink'
                }`}
              >
                <p>{m.content}</p>
                {m.cta && (
                  <Link
                    href={m.cta.href}
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-flex text-xs font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:text-accent-hover"
                  >
                    {m.cta.label} →
                  </Link>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="border-t border-border bg-surface px-4 py-3">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => send(p)}
                className="rounded-full border border-border bg-surface-alt/70 px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
              >
                {p}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <label htmlFor="tm-assistant-input" className="sr-only">
              Tulis pertanyaan bantuan
            </label>
            <input
              id="tm-assistant-input"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Tanya cara pakai TanyaMateri..."
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <button
              type="submit"
              aria-label="Kirim pertanyaan"
              disabled={!draft.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Send size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
