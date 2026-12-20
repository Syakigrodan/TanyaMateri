'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { FileText, FileImage, Presentation, File, RotateCcw, Layers } from 'lucide-react'
import { EmptyState, Icon } from '@/components/ui'

export type LibraryMaterial = {
  id: string
  title: string
  file_type: string | null
  file_name: string | null
  created_at: string
}

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'pdf', label: 'PDF' },
  { key: 'ppt', label: 'PPT' },
  { key: 'docx', label: 'DOCX' },
  { key: 'foto', label: 'Foto' },
  { key: 'teks', label: 'Teks' },
] as const

type FilterKey = (typeof FILTERS)[number]['key']
type SortKey = 'newest' | 'oldest' | 'title'

function fmtDate(s: string) {
  try {
    return new Date(s).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function matchesFilter(fileType: string | null, filter: FilterKey) {
  if (filter === 'all') return true
  const ft = (fileType || '').toLowerCase()
  if (filter === 'pdf') return ft === 'pdf'
  if (filter === 'ppt') return ft === 'ppt' || ft === 'pptx'
  if (filter === 'docx') return ft === 'docx'
  if (filter === 'foto') return ['png', 'jpg', 'jpeg', 'webp'].includes(ft)
  if (filter === 'teks') return ['txt', 'md', 'csv'].includes(ft)
  return true
}

function fileIconFor(fileType: string | null) {
  const ft = (fileType || '').toLowerCase()
  if (ft === 'paket') return Layers
  if (ft === 'pptx' || ft === 'ppt') return Presentation
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ft)) return FileImage
  if (ft === 'pdf' || ft === 'docx' || ft === 'txt' || ft === 'md') return FileText
  return File
}

export function LibraryGrid({
  materials,
  query,
}: {
  materials: LibraryMaterial[]
  query: string
}) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sort, setSort] = useState<SortKey>('newest')

  const visible = useMemo(() => {
    const filtered = materials.filter((m) => matchesFilter(m.file_type, filter))
    const copy = [...filtered]
    if (sort === 'newest') {
      copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    } else if (sort === 'oldest') {
      copy.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    } else {
      copy.sort((a, b) => a.title.localeCompare(b.title, 'id'))
    }
    return copy
  }, [materials, filter, sort])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter tipe file">
          {FILTERS.map((f) => {
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`h-8 rounded-full px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-accent text-white'
                    : 'border border-border bg-surface text-muted hover:bg-surface-alt hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        <label className="flex items-center gap-2 text-xs text-muted">
          <span>Urutkan:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="title">Judul A–Z</option>
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={query || filter !== 'all' ? 'Tidak ada materi yang cocok' : 'Pustaka masih kosong'}
          description={
            query || filter !== 'all'
              ? 'Coba ubah kata kunci atau pilih filter tipe file lain.'
              : 'Unggah materi pertamamu untuk mulai membuat ringkasan, kuis, dan flashcard.'
          }
          action={
            filter !== 'all' ? (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-alt"
              >
                <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
                Reset filter
              </button>
            ) : query ? (
              <Link
                href="/app/library"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink no-underline hover:bg-surface-alt"
              >
                <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
                Reset pencarian
              </Link>
            ) : (
              <Link
                href="/app/upload"
                className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline hover:bg-accent-hover"
              >
                Unggah materi
              </Link>
            )
          }
        />
      ) : (
        <div className="tm-stagger grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((m) => {
            const FileIcon = fileIconFor(m.file_type)
            const isPaket = m.file_type === 'paket'
            const ext = isPaket ? 'PAKET' : (m.file_type || 'FILE').toUpperCase()
            return (
              <Link key={m.id} href={`/app/material/${m.id}`} className="group block no-underline">
                <div className="mx-auto flex w-full max-w-[190px] flex-col">
                  <div className="relative aspect-[3/4.2]">
                    <div className="absolute inset-y-[4px] -right-[4px] w-[7px] rounded-r-[2px] border border-l-0 border-[#DDD4C6] bg-[repeating-linear-gradient(180deg,#FFFCF7_0px,#FFFCF7_2px,#EFE8DB_2px,#EFE8DB_3px)] dark:border-[#3A3F4A] dark:bg-[repeating-linear-gradient(180deg,#202633_0px,#202633_2px,#181D28_2px,#181D28_3px)]" aria-hidden="true" />
                    <div className="absolute inset-x-[6px] -bottom-[4px] h-[6px] rounded-b-[2px] border border-t-0 border-[#DDD4C6] bg-[#F7F2E9] dark:border-[#3A3F4A] dark:bg-[#1C2230]" aria-hidden="true" />
                    <div className="absolute inset-0 overflow-hidden rounded-r-[6px] rounded-l-[3px] border border-[#D2C8B8] bg-[linear-gradient(180deg,#FFFCF6_0%,#F6F0E6_100%)] shadow-[2px_3px_10px_-4px_rgba(17,17,17,0.28),0_1px_0_rgba(255,255,255,0.9)_inset] transition-all duration-200 group-hover:-translate-y-1.5 group-hover:shadow-[4px_10px_20px_-8px_rgba(17,17,17,0.35)] dark:border-[#4A5162] dark:bg-[linear-gradient(180deg,#1E2533_0%,#181D28_100%)] dark:shadow-[2px_4px_14px_-4px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.04)_inset]">
                      <div className="absolute inset-y-0 left-0 w-[20px] bg-[linear-gradient(90deg,#D8CCB8_0%,#EDE4D3_35%,#E2D8C6_70%,#D6CABB_100%)] dark:bg-[linear-gradient(90deg,#1C2230_0%,#2B3344_35%,#252C3B_70%,#1E2532_100%)]" />
                      <div className="absolute inset-y-0 left-[20px] w-px bg-[#C8BCA8] dark:bg-[#4E5668]" />
                      <div className="absolute inset-y-0 left-[6px] w-px bg-[#C8BCA8]/60 dark:bg-[#5A6376]/60" />
                      <div className="absolute inset-y-0 left-[10px] w-px bg-[#C8BCA8]/40 dark:bg-[#5A6376]/40" />
                      <div className="absolute left-[20px] right-0 top-0 h-[5px] bg-accent/85" />
                      <div className="absolute inset-[6px] left-[26px] rounded-[2px] border border-[#DDD4C6]/80 dark:border-[#3A4252]/80 pointer-events-none" aria-hidden="true" />
                      <div className="absolute right-3 top-3">
                        <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted/90">{ext}</span>
                      </div>
                      <div className="flex h-full flex-col px-3.5 pb-3 pl-9 pt-5">
                        <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-muted">
                          {isPaket ? 'Set belajar' : 'Materi'}
                        </p>
                        <h3 className="mt-2 line-clamp-4 font-display text-[15px] font-bold leading-[1.25] tracking-tight text-ink">
                          {m.title}
                        </h3>
                        <div className="mt-2.5 h-px w-8 bg-accent/60" />
                        <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-muted">
                          {m.file_name || 'Catatan teks'}
                        </p>
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <span className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-wide text-muted">
                            <Icon icon={FileIcon} size={11} className="text-accent" />
                            <span className="truncate">{isPaket ? 'Paket' : 'File'}</span>
                          </span>
                          <span className="shrink-0 text-[9px] text-muted">{fmtDate(m.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
