'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  FileText,
  Plus,
  Library,
  BarChart3,
  BookOpen,
  User,
  CornerDownLeft,
  X,
} from 'lucide-react'
import { Badge, EmptyState } from '@/components/ui'

type MaterialItem = {
  id: string
  title: string
  file_type: string | null
  file_name: string | null
}

type PaletteEntry = {
  id: string
  label: string
  hint?: string
  badge?: string
  href: string
  kind: 'action' | 'material'
}

const STATIC_ACTIONS: PaletteEntry[] = [
  { id: 'act-upload', label: 'Unggah materi baru', hint: 'PDF, PPT, DOCX, foto, atau teks', href: '/app/upload', kind: 'action' },
  { id: 'act-home', label: 'Beranda', hint: 'Ringkasan aktivitas & materi terbaru', href: '/app', kind: 'action' },
  { id: 'act-library', label: 'Pustaka materi', hint: 'Cari & filter semua materi', href: '/app/library', kind: 'action' },
  { id: 'act-progress', label: 'Dashboard progres', hint: 'Skor kuis, streak, & topik lemah', href: '/app/progress', kind: 'action' },
  { id: 'act-profile', label: 'Profil & tema', hint: 'Pengaturan akun & mode gelap', href: '/app/profile', kind: 'action' },
]

function ActionIcon({ id, kind }: { id: string; kind: 'action' | 'material' }) {
  if (kind === 'material') return <FileText size={16} strokeWidth={1.8} aria-hidden="true" />
  if (id === 'act-upload') return <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
  if (id === 'act-library') return <Library size={16} strokeWidth={1.8} aria-hidden="true" />
  if (id === 'act-progress') return <BarChart3 size={16} strokeWidth={1.8} aria-hidden="true" />
  if (id === 'act-profile') return <User size={16} strokeWidth={1.8} aria-hidden="true" />
  return <BookOpen size={16} strokeWidth={1.8} aria-hidden="true" />
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState('')
  const [materials, setMaterials] = useState<MaterialItem[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20)

    let cancelled = false
    setLoading(true)
    fetch('/api/materials')
      .then((res) => (res.ok ? res.json() : { materials: [] }))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.materials)) {
          setMaterials(data.materials)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      clearTimeout(focusTimer)
    }
  }, [open])

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase()
    const matEntries: PaletteEntry[] = materials.map((m) => ({
      id: `mat-${m.id}`,
      label: m.title,
      hint: m.file_name || 'Catatan teks',
      badge: (m.file_type || 'FILE').toUpperCase(),
      href: `/app/material/${m.id}`,
      kind: 'material',
    }))

    const all = [...matEntries, ...STATIC_ACTIONS]
    if (!q) {
      return [...STATIC_ACTIONS.slice(0, 2), ...matEntries.slice(0, 8)]
    }
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.hint || '').toLowerCase().includes(q) ||
        (item.badge || '').toLowerCase().includes(q),
    )
  }, [materials, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  function go(href: string) {
    onClose()
    router.push(href)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (entries.length ? (i + 1) % entries.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (entries.length ? (i - 1 + entries.length) % entries.length : 0))
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault()
      go(entries[activeIndex].href)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian cepat materi dan navigasi"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-surface shadow-md"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search size={18} strokeWidth={1.8} className="shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari materi atau lompat ke halaman..."
            aria-label="Cari materi atau halaman"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-muted/80 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-alt hover:text-ink"
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {loading && materials.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">Memuat daftar materi...</p>
          ) : entries.length === 0 ? (
            <div className="p-2">
              <EmptyState
                title="Tidak ada hasil cocok"
                description="Coba kata kunci lain atau unggah materi baru."
              />
            </div>
          ) : (
            <ul role="listbox" aria-label="Hasil pencarian" className="space-y-1">
              {entries.map((item, idx) => {
                const active = idx === activeIndex
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => go(item.href)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        active ? 'bg-accent-soft text-ink' : 'text-ink hover:bg-surface-alt'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                            active ? 'bg-accent text-white' : 'bg-surface-alt text-accent'
                          }`}
                        >
                          <ActionIcon id={item.id} kind={item.kind} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{item.label}</p>
                          {item.hint && (
                            <p className="truncate text-xs text-muted">{item.hint}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.badge && <Badge tone="neutral">{item.badge}</Badge>}
                        {active && (
                          <CornerDownLeft
                            size={14}
                            strokeWidth={1.8}
                            className="text-accent"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-alt/50 px-4 py-2 text-[11px] text-muted">
          <span>↑↓ pilih · Enter buka · Esc tutup</span>
          <span>Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  )
}
