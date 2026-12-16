'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { FileText, FileImage, Presentation, File, ArrowUpRight, RotateCcw } from 'lucide-react'
import { Badge, Card, CardBody, EmptyState, Icon } from '@/components/ui'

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
        <div className="tm-stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((m) => {
            const FileIcon = fileIconFor(m.file_type)
            const ext = (m.file_type || 'FILE').toUpperCase()
            return (
              <Link key={m.id} href={`/app/material/${m.id}`} className="group block no-underline">
                <Card className="h-full transition-all duration-[var(--dur-fast)] group-hover:-translate-y-0.5 group-hover:border-accent/50 group-hover:shadow-md">
                  <CardBody className="flex h-full flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-alt text-accent">
                          <Icon icon={FileIcon} size={18} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-semibold text-ink group-hover:text-accent">
                            {m.title}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {m.file_name || 'Catatan teks'}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.8}
                        className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                      <Badge tone="neutral">{ext}</Badge>
                      <span className="text-xs text-muted">{fmtDate(m.created_at)}</span>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
