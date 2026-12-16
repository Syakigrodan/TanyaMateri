import Link from 'next/link'
import {
  FileText,
  FileImage,
  Presentation,
  File,
  Search,
  Clock,
  Plus,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { OnboardingChecklist } from '@/components/OnboardingChecklist'
import { Badge, Card, CardBody, EmptyState, Icon, Progress } from '@/components/ui'

export const dynamic = 'force-dynamic'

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

function fileIconFor(t?: string | null) {
  const ft = (t || '').toLowerCase()
  if (ft === 'pptx' || ft === 'ppt') return Presentation
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ft)) return FileImage
  if (ft === 'pdf' || ft === 'docx' || ft === 'txt' || ft === 'md') return FileText
  return File
}

const CATS = [
  { key: '', label: 'Semua' },
  { key: 'pdf', label: 'PDF' },
  { key: 'pptx', label: 'PPT' },
  { key: 'docx', label: 'DOCX' },
  { key: 'foto', label: 'Foto' },
  { key: 'teks', label: 'Teks' },
]

export default async function AppHome({
  searchParams,
}: {
  searchParams: { q?: string; type?: string }
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const name = (user?.user_metadata?.name as string) || 'Teman'
  const q = (searchParams?.q || '').trim()
  const type = (searchParams?.type || '').trim().toLowerCase()

  let query = supabase
    .from('materials')
    .select('id,title,file_type,created_at,file_name')
    .order('created_at', { ascending: false })
    .limit(24)
  if (q) query = query.ilike('title', `%${q}%`)
  const { data: materials, error } = await query
  const filtered = (materials || []).filter((m) =>
    !type || type === 'all'
      ? true
      : (m.file_type || '').toLowerCase() === type ||
        (type === 'foto' &&
          ['png', 'jpg', 'jpeg', 'webp'].includes((m.file_type || '').toLowerCase())) ||
        (type === 'teks' &&
          ['txt', 'md', 'csv'].includes((m.file_type || '').toLowerCase())),
  )

  const [{ data: attempts }, { data: latestRows }, { count: materialTotal }, { count: attemptTotal }] =
    await Promise.all([
      supabase
        .from('quiz_attempts')
        .select('score,total,weak_topics,material_id')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('materials')
        .select('id,title,file_type,created_at,extracted_text')
        .order('created_at', { ascending: false })
        .limit(12),
      supabase.from('materials').select('id', { count: 'exact', head: true }),
      supabase.from('quiz_attempts').select('id', { count: 'exact', head: true }),
    ])

  const latest = ((latestRows || []).find((m) => (m.extracted_text || '').trim().length < 30) ||
    (latestRows || [])[0] ||
    null) as any
  const latestNeedsText = !!latest && (latest.extracted_text || '').trim().length < 30

  const weak = (attempts || []).find((a) => a.total > 0 && a.score / a.total < 0.7)
  let weakMat: { id: string; title: string } | null = null
  if (weak) {
    const { data: wm } = await supabase
      .from('materials')
      .select('id,title')
      .eq('id', weak.material_id)
      .maybeSingle()
    weakMat = wm || null
  }

  const scored = (attempts || []).filter((a) => a.total > 0)
  const avgScore = scored.length
    ? Math.round(scored.reduce((acc, a) => acc + (a.score / a.total) * 100, 0) / scored.length)
    : null

  const matTotalNum = materialTotal ?? 0
  const attTotalNum = attemptTotal ?? 0
  const showOnboarding = matTotalNum === 0 || attTotalNum === 0

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Selamat datang, {name || 'Teman'}
          </h1>
          <p className="mt-1 text-sm text-muted sm:text-base">
            Mau belajar materi apa hari ini?
          </p>
        </div>
        <Link
          href="/app/upload"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
        >
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          Unggah materi baru
        </Link>
      </div>

      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-accent-soft px-5 py-5 sm:px-6">
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-display text-xl font-bold text-ink">
            Mulai dari materi kuliahmu
          </h2>
          <p className="mt-1 text-sm text-ink/80">
            Unggah PDF, PPT, DOCX, teks, atau foto catatan. Ringkasan, kuis, dan flashcard dibuat langsung dari materimu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/app/upload"
            className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
          >
            Unggah materi
          </Link>
          <Link
            href="/app/library"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink no-underline transition-colors hover:bg-surface-alt"
          >
            Buka pustaka
          </Link>
        </div>
      </div>

      {showOnboarding && (
        <OnboardingChecklist materialCount={matTotalNum} attemptCount={attTotalNum} />
      )}

      {/* Continue learning */}
      {latest && (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-alt text-accent">
                <Icon icon={fileIconFor(latest.file_type)} size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Lanjutkan belajar
                  </span>
                  <Badge tone="neutral">{(latest.file_type || 'FILE').toUpperCase()}</Badge>
                </div>
                <p className="mt-0.5 truncate font-display text-lg font-semibold text-ink">
                  {latest.title}
                </p>
                <p className="text-xs text-muted">
                  {latestNeedsText
                    ? 'Teks materi masih perlu dicek sebelum fitur AI bisa dipakai.'
                    : `Ditambahkan ${fmtDate(latest.created_at)}`}
                </p>
              </div>
            </div>
            <Link
              href={`/app/material/${latest.id}${latestNeedsText ? '' : '?tab=ringkasan'}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-white no-underline shadow-sm transition-colors hover:bg-accent-hover"
            >
              {latestNeedsText ? 'Cek materi' : 'Lanjutkan'}
              <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </CardBody>
        </Card>
      )}

      {/* 3 KPIs */}
      <div className="tm-stagger grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Materi tersimpan</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">{matTotalNum}</p>
            </div>
            <Badge tone="neutral">Pustaka</Badge>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Kuis dikerjakan</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">{attTotalNum}</p>
            </div>
            <Badge tone="neutral">Latihan</Badge>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Rata-rata skor</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">
                {avgScore === null ? '—' : `${avgScore}%`}
              </p>
            </div>
            {avgScore !== null ? (
              <Progress value={avgScore} max={100} ring />
            ) : (
              <Badge tone="neutral">Belum ada</Badge>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Search & Filter chips */}
      <div className="space-y-3">
        <form className="flex flex-wrap gap-2 sm:flex-nowrap">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari judul materi atau topik..."
              aria-label="Cari materi"
              className="h-11 w-full rounded-md border border-border bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {type ? <input type="hidden" name="type" value={type} /> : null}
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-alt"
          >
            Cari
          </button>
          {(q || type) && (
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-4 text-sm font-medium text-muted no-underline transition-colors hover:bg-surface-alt hover:text-ink"
            >
              <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
              Reset
            </Link>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2" role="navigation" aria-label="Filter tipe materi">
          {CATS.map((c) => {
            const active = (type || '') === c.key
            const href = c.key
              ? `/app?type=${encodeURIComponent(c.key)}${q ? `&q=${encodeURIComponent(q)}` : ''}`
              : q
                ? `/app?q=${encodeURIComponent(q)}`
                : '/app'
            return (
              <Link
                key={c.label}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium no-underline transition-colors ${
                  active
                    ? 'bg-accent text-white'
                    : 'border border-border bg-surface text-muted hover:bg-surface-alt hover:text-ink'
                }`}
              >
                {c.label}
              </Link>
            )
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[var(--warn)]/40 bg-surface p-4 text-sm text-[var(--warn)]"
        >
          <AlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            Tidak bisa memuat data. Pastikan <code>supabase/schema.sql</code> sudah dijalankan.{' '}
            <span className="text-xs opacity-80">({error.message})</span>
          </div>
        </div>
      )}

      {/* Material Grid */}
      <section aria-labelledby="materi-kamu-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="materi-kamu-heading" className="font-display text-2xl font-bold text-ink">
              Materi kamu
            </h2>
            <p className="text-sm text-muted">
              {filtered.length > 0
                ? `${filtered.length} materi${q || type ? ' cocok' : ' terbaru'} ditampilkan.`
                : 'Pilih materi untuk mulai belajar.'}
            </p>
          </div>
          {filtered.length > 0 && (
            <Link href="/app/library" className="text-sm font-medium text-accent no-underline hover:text-accent-hover">
              Lihat semua →
            </Link>
          )}
        </div>

        {!filtered || filtered.length === 0 ? (
          <EmptyState
            title={q || type ? 'Tidak ada materi yang cocok' : 'Belum ada materi'}
            description={
              q || type
                ? 'Coba kata kunci atau kategori tipe file lain.'
                : 'Unggah PDF, PPT, DOCX, teks, atau foto catatan untuk mulai belajar.'
            }
            action={
              q || type ? (
                <Link
                  href="/app"
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink no-underline hover:bg-surface-alt"
                >
                  <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
                  Reset pencarian
                </Link>
              ) : (
                <Link
                  href="/app/upload"
                  className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-white no-underline hover:bg-accent-hover"
                >
                  <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
                  Unggah materi pertama
                </Link>
              )
            }
          />
        ) : (
          <div className="tm-stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((m) => {
              const FileIcon = fileIconFor(m.file_type)
              return (
                <Link key={m.id} href={`/app/material/${m.id}`} className="group block no-underline">
                  <Card className="h-full transition-all duration-[var(--dur-fast)] group-hover:-translate-y-0.5 group-hover:border-accent/50 group-hover:shadow-md">
                    <CardBody className="flex h-full flex-col justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-alt text-accent">
                          <Icon icon={FileIcon} size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-base font-semibold text-ink group-hover:text-accent">
                            {m.title}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {m.file_name || 'Catatan teks'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                        <Badge tone="neutral">{(m.file_type || 'FILE').toUpperCase()}</Badge>
                        <span className="text-xs text-muted">{fmtDate(m.created_at)}</span>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Review weak material */}
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
              <Clock size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold text-ink">
                {weakMat ? `${weakMat.title} perlu diulang` : 'Belum ada materi yang perlu diulang'}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {weakMat
                  ? 'Ada topik yang masih lemah dari kuis terakhir. Buka materi, lalu ulangi kuisnya.'
                  : 'Kerjakan kuis dulu, nanti materi yang perlu diulang akan muncul di sini.'}
              </p>
            </div>
          </div>
          {weakMat ? (
            <Link
              href={`/app/material/${weakMat.id}`}
              className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline hover:bg-accent-hover"
            >
              Buka materi
            </Link>
          ) : (
            <Link
              href="/app/upload"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink no-underline hover:bg-surface-alt"
            >
              Unggah materi
            </Link>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
