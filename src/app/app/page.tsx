import Link from 'next/link'
import {
  FileText,
  FileImage,
  Presentation,
  File,
  Layers,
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
  if (ft === 'paket') return Layers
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
          <div className="tm-stagger grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((m) => {
              const FileIcon = fileIconFor(m.file_type)
              const ext = (m.file_type || 'file').toLowerCase()
              const isPaket = ext === 'paket'
              const label = isPaket ? 'PAKET' : (m.file_type || 'FILE').toUpperCase()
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
                        <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted/90">{label}</span>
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
