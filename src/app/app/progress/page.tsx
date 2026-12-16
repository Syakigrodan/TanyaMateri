import Link from 'next/link'
import { Flame, ArrowUpRight, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Badge, Card, CardBody, EmptyState, Progress } from '@/components/ui'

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

function dayKeyJakarta(d: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

function computeStreak(dates: string[]): number {
  if (!dates.length) return 0
  const days = new Set(
    dates
      .map((s) => new Date(s))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map(dayKeyJakarta),
  )
  const now = new Date()
  const todayKey = dayKeyJakarta(now)
  const yesterday = new Date(now.getTime() - 86400000)
  const yesterdayKey = dayKeyJakarta(yesterday)

  let cursor: Date | null = days.has(todayKey)
    ? now
    : days.has(yesterdayKey)
      ? yesterday
      : null
  if (!cursor) return 0

  let streak = 0
  while (cursor && days.has(dayKeyJakarta(cursor))) {
    streak += 1
    cursor = new Date(cursor.getTime() - 86400000)
  }
  return streak
}

export default async function ProgressPage() {
  const supabase = await createClient()

  const [{ data: materials, error: mErr }, { data: attempts, error: aErr }] = await Promise.all([
    supabase
      .from('materials')
      .select('id,title,file_type,created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('quiz_attempts')
      .select('id,material_id,score,total,weak_topics,created_at')
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  const byMaterial = new Map<
    string,
    { attempts: number; best: number; last: number; lastTotal: number; weak: string[]; lastAt: string }
  >()
  for (const a of attempts || []) {
    const cur = byMaterial.get(a.material_id) || {
      attempts: 0,
      best: 0,
      last: 0,
      lastTotal: 0,
      weak: [] as string[],
      lastAt: a.created_at,
    }
    cur.attempts += 1
    const pct = a.total ? Math.round((a.score / a.total) * 100) : 0
    if (pct > cur.best) cur.best = pct
    if (cur.attempts === 1) {
      cur.last = a.score
      cur.lastTotal = a.total
      cur.lastAt = a.created_at
    }
    const wt = Array.isArray(a.weak_topics) ? a.weak_topics : []
    for (const t of wt) {
      const s = String(t)
      if (s && !cur.weak.includes(s)) cur.weak.push(s)
    }
    byMaterial.set(a.material_id, cur)
  }

  const totalAttempts = (attempts || []).length
  const avg = totalAttempts
    ? Math.round(
        (attempts || []).reduce((acc, a) => acc + (a.total ? (a.score / a.total) * 100 : 0), 0) /
          totalAttempts,
      )
    : null
  const streak = computeStreak((attempts || []).map((a) => a.created_at))
  const materialTitle = new Map((materials || []).map((m) => [m.id, m.title]))
  const weakGroups = Array.from(byMaterial.entries())
    .filter(([, v]) => v.weak.length > 0)
    .map(([id, v]) => ({ id, title: materialTitle.get(id) || 'Materi', weak: v.weak }))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Dashboard progres
        </h1>
        <p className="mt-1 text-sm text-muted">
          Pantau rata-rata skor, riwayat latihan, dan topik yang perlu diulang lintas materi.
        </p>
      </div>

      {(mErr || aErr) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--warn)]/40 bg-surface p-4 text-sm text-[var(--warn)]"
        >
          <AlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>Sebagian data gagal dimuat: {mErr?.message || aErr?.message}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="tm-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-muted">Total materi</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {materials?.length ?? 0}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-xs font-medium text-muted">Percobaan kuis</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{totalAttempts}</p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Rata-rata skor</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">
                {avg === null ? '—' : `${avg}%`}
              </p>
            </div>
            {avg !== null && <Progress value={avg} max={100} ring />}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Streak latihan</p>
              <p className="mt-1 font-display text-3xl font-bold text-ink">{streak} hari</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent">
              <Flame size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Weak topics */}
      <Card>
        <CardBody className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-ink">
            Topik yang perlu diulang
          </h2>
          {weakGroups.length === 0 ? (
            <p className="text-sm text-muted">
              Belum ada topik lemah. Kerjakan kuis dulu, lalu topik yang salah akan muncul di sini.
            </p>
          ) : (
            <>
              <p className="text-xs text-muted">
                Klik topik untuk membuka ringkasan materinya dan mengulang bagian yang masih lemah.
              </p>
              <div className="flex flex-wrap gap-2">
                {weakGroups
                  .flatMap((g) =>
                    g.weak.slice(0, 2).map((t, i) => (
                      <Link
                        key={`${g.id}-${i}`}
                        href={`/app/material/${g.id}?tab=ringkasan`}
                        title={`Buka ${g.title}`}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-accent-soft px-3 py-1.5 text-xs font-medium text-ink no-underline transition-colors hover:border-accent"
                      >
                        <span className="truncate font-semibold text-accent">{t}</span>
                        <span className="truncate text-muted">· {g.title}</span>
                      </Link>
                    )),
                  )
                  .slice(0, 12)}
              </div>
            </>
          )}
        </CardBody>
      </Card>

      {/* Attempt history */}
      <section className="space-y-3" aria-labelledby="riwayat-kuis-heading">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="riwayat-kuis-heading" className="font-display text-2xl font-bold text-ink">
            Riwayat kuis terbaru
          </h2>
          <span className="text-xs text-muted">Total: {totalAttempts} percobaan</span>
        </div>

        {totalAttempts === 0 ? (
          <EmptyState
            title="Belum ada percobaan kuis"
            description="Buka materi di pustaka lalu kerjakan kuis untuk melihat riwayat skor dan perkembanganmu."
            action={
              <Link
                href="/app/library"
                className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline hover:bg-accent-hover"
              >
                Buka pustaka
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {(attempts || []).slice(0, 10).map((a) => {
              const pct = a.total ? Math.round((a.score / a.total) * 100) : 0
              const title = materialTitle.get(a.material_id) || 'Materi'
              return (
                <Link
                  key={a.id}
                  href={`/app/material/${a.material_id}?tab=kuis`}
                  className="block no-underline"
                >
                  <Card className="transition-colors hover:border-accent/50">
                    <CardBody className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {fmtDate(a.created_at)} · Skor {a.score}/{a.total} poin
                        </p>
                      </div>
                      <div className="w-full sm:w-44">
                        <Progress value={pct} max={100} label="Skor" />
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Per-material summary */}
      <section className="space-y-3" aria-labelledby="progres-materi-heading">
        <h2 id="progres-materi-heading" className="font-display text-2xl font-bold text-ink">
          Progres per materi
        </h2>

        {!materials || materials.length === 0 ? (
          <EmptyState
            title="Belum ada materi"
            description="Unggah materi kuliah pertamamu untuk mulai belajar."
            action={
              <Link
                href="/app/upload"
                className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-white no-underline hover:bg-accent-hover"
              >
                Unggah materi
              </Link>
            }
          />
        ) : (
          <div className="tm-stagger space-y-2.5">
            {materials.map((m) => {
              const p = byMaterial.get(m.id)
              const best = p?.best ?? null
              const tone =
                best === null ? 'neutral' : best >= 80 ? 'success' : best >= 60 ? 'warn' : 'danger'
              const statusLabel =
                best === null ? 'Belum dikerjakan' : best >= 80 ? 'Dikuasai' : 'Pahami ulang'

              return (
                <Link
                  key={m.id}
                  href={`/app/material/${m.id}`}
                  className="group block no-underline"
                >
                  <Card className="transition-all duration-[var(--dur-fast)] group-hover:-translate-y-0.5 group-hover:border-accent/50 group-hover:shadow-md">
                    <CardBody className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-display text-base font-semibold text-ink group-hover:text-accent">
                            {m.title}
                          </h3>
                          <ArrowUpRight
                            size={14}
                            strokeWidth={1.8}
                            className="shrink-0 text-muted group-hover:text-accent"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {p
                            ? `${p.attempts} percobaan · terakhir ${p.last}/${p.lastTotal} (${fmtDate(p.lastAt)})`
                            : 'Belum ada kuis'}
                          {p && p.weak.length > 0
                            ? ` · perlu diulang: ${p.weak.slice(0, 2).join(', ')}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge tone={tone}>{statusLabel}</Badge>
                        <span className="w-12 text-right font-display text-lg font-bold text-ink">
                          {best === null ? '—' : `${best}%`}
                        </span>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
