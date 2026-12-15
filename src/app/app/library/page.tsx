import Link from 'next/link'
import { Plus, Search, RotateCcw, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { LibraryGrid } from '@/components/LibraryGrid'

export const dynamic = 'force-dynamic'

export default async function LibraryPage({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = await createClient()
  const q = (searchParams?.q || '').trim()
  let query = supabase
    .from('materials')
    .select('id,title,file_type,file_name,created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(100)
  if (q) query = query.ilike('title', `%${q}%`)
  const { data: materials, error, count } = await query
  const total = count ?? materials?.length ?? 0
  const shown = materials?.length ?? 0

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Pustaka materi
          </h1>
          <p className="mt-1 text-sm text-muted">
            {error
              ? 'Semua materi yang pernah kamu unggah.'
              : q
                ? `${total} materi cocok dengan "${q}".`
                : `${total} materi tersimpan${shown < total ? `, menampilkan ${shown} terbaru` : ''}.`}
          </p>
        </div>
        <Link
          href="/app/upload"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
        >
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          Unggah
        </Link>
      </div>

      <form className="flex flex-wrap gap-2 sm:flex-nowrap">
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <Search
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            name="q"
            defaultValue={q}
            placeholder="Cari nama materi..."
            aria-label="Cari nama materi"
            className="h-10 w-full rounded-md border border-border bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-alt"
        >
          Cari
        </button>
        {q && (
          <Link
            href="/app/library"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-4 text-sm font-medium text-muted no-underline transition-colors hover:bg-surface-alt hover:text-ink"
          >
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
            Reset
          </Link>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[var(--warn)]/40 bg-surface p-4 text-sm text-[var(--warn)]"
        >
          <AlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>Gagal memuat pustaka: {error.message}</span>
        </div>
      )}

      <LibraryGrid materials={materials || []} query={q} />
    </div>
  )
}
