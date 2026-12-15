import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function fmtDate(s: string) {
  try { return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' }
}

export default async function ProgressPage() {
  const supabase = await createClient()

  const [{ data: materials, error: mErr }, { data: attempts, error: aErr }] = await Promise.all([
    supabase.from('materials').select('id,title,file_type,created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('quiz_attempts').select('id,material_id,score,total,weak_topics,created_at').order('created_at', { ascending: false }).limit(200),
  ])

  // material lookup not needed for rendering but kept simple via byMaterial map
  const byMaterial = new Map<string, { attempts: number; best: number; last: number; lastTotal: number; weak: string[]; lastAt: string }>()
  for (const a of (attempts || [])) {
    const cur = byMaterial.get(a.material_id) || { attempts: 0, best: 0, last: 0, lastTotal: 0, weak: [] as string[], lastAt: a.created_at }
    cur.attempts += 1
    const pct = a.total ? Math.round((a.score / a.total) * 100) : 0
    if (pct > cur.best) cur.best = pct
    // attempts are desc by created_at, so first seen is last
    if (cur.attempts === 1) { cur.last = a.score; cur.lastTotal = a.total; cur.lastAt = a.created_at }
    const wt = Array.isArray(a.weak_topics) ? a.weak_topics : []
    for (const t of wt) { const s = String(t); if (s && !cur.weak.includes(s)) cur.weak.push(s) }
    byMaterial.set(a.material_id, cur)
  }

  const totalAttempts = (attempts || []).length
  const avg = totalAttempts ? Math.round((attempts || []).reduce((acc, a) => acc + (a.total ? (a.score / a.total) * 100 : 0), 0) / totalAttempts) : null
  const materialTitle = new Map((materials || []).map(m => [m.id, m.title]))
  const weakGroups = Array.from(byMaterial.entries())
    .filter(([, v]) => v.weak.length > 0)
    .map(([id, v]) => ({ id, title: materialTitle.get(id) || 'Materi', weak: v.weak }))

  return (
    <div>
      <div className="sec" style={{ marginTop: 0 }}>
        <div>
          <h2 style={{ fontSize: 28 }}>Dashboard progres</h2>
          <p className="sub">Lihat topik yang dikuasai dan yang perlu diulang, lintas materi.</p>
        </div>
      </div>

      {(mErr || aErr) && <div className="warn" style={{ marginBottom: 16 }}>Sebagian data gagal dimuat: {mErr?.message || aErr?.message}</div>}

      <div className="stt" style={{ marginBottom: 22 }}>
        <div><b>{materials?.length ?? 0}</b>Total materi</div>
        <div><b>{totalAttempts}</b>Percobaan kuis</div>
        <div><b>{avg === null ? '—' : `${avg}%`}</b>Rata-rata skor</div>
      </div>

      {totalAttempts === 0 && (materials?.length ?? 0) > 0 && (
        <div className="warn" style={{ marginBottom: 20 }}>
          Belum ada percobaan kuis. <Link href="/app" style={{ color: 'var(--pu)', fontWeight: 700 }}>Buka materi</Link> lalu kerjakan kuis untuk melihat progres di sini.
        </div>
      )}

      <div className="card white" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 20, marginBottom: 10 }}>Topik yang perlu diulang</h3>
        {weakGroups.length === 0 ? (
          <p className="muted">Belum ada topik lemah. Kerjakan kuis dulu, lalu topik yang salah akan muncul di sini.</p>
        ) : (
          <>
            <p className="small" style={{ marginBottom: 10 }}>Klik topik untuk membuka materinya. Ulangi bagian yang masih lemah lewat kuis.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {weakGroups.flatMap(g => g.weak.slice(0, 2).map((t, i) => (
                <Link
                  key={`${g.id}-${i}`}
                  className="pill co"
                  href={`/app/material/${g.id}?tab=ringkasan`}
                  title={`Buka ${g.title}`}
                  style={{ textDecoration: 'none' }}
                >
                  {t} <span style={{ fontWeight: 600, opacity: 0.75 }}>· {g.title.length > 22 ? g.title.slice(0, 20) + '…' : g.title}</span>
                </Link>
              ))).slice(0, 12)}
            </div>
          </>
        )}
      </div>

      <div className="sec">
        <h2>Progres per materi</h2>
        <span className="small">Total percobaan kuis: {totalAttempts}</span>
      </div>

      {(!materials || materials.length === 0) ? (
        <div className="empty">Belum ada materi. <Link href="/app/upload" style={{ color: 'var(--pu)', fontWeight: 700 }}>Unggah materi</Link> untuk mulai.</div>
      ) : (
        <div className="list">
          {materials.map(m => {
            const p = byMaterial.get(m.id)
            const best = p?.best ?? null
            return (
              <Link key={m.id} className="mrow" href={`/app/material/${m.id}`}>
                <div className="ic" style={{ background: best === null ? '#CDBFB6' : best >= 80 ? '#2F9C8E' : best >= 60 ? '#F2A540' : '#D94B42' }}>
                  {best === null ? '—' : `${best}%`}
                </div>
                <div className="meta">
                  <b>{m.title}</b>
                  <small>
                    {p ? `${p.attempts} percobaan · terakhir ${p.last}/${p.lastTotal} (${fmtDate(p.lastAt)})` : 'Belum ada kuis'}
                    {p && p.weak.length > 0 ? ` · perlu diulang: ${p.weak.slice(0, 2).join(', ')}` : ''}
                  </small>
                </div>
                <div className="act"><span className="badge">{best === null ? 'Belum dikerjakan' : best >= 80 ? 'Dikuasai' : 'Pahami ulang'}</span></div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
