import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function fmtDate(s: string) {
  try { return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' }
}
function colorFor(t?: string | null) {
  const m: Record<string, string> = { pdf: '#D9534F', pptx: '#E58A3B', ppt: '#E58A3B', docx: '#3F7CB8', txt: '#8A6D5E', md: '#8A6D5E', png: '#3F9B7A', jpg: '#3F9B7A', jpeg: '#3F9B7A', webp: '#3F9B7A' }
  return m[(t || '').toLowerCase()] || '#7966B3'
}

export default async function AppHome({ searchParams }: { searchParams: { q?: string; type?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const name = (user?.user_metadata?.name as string) || 'Teman'
  const q = (searchParams?.q || '').trim()
  const type = (searchParams?.type || '').trim().toLowerCase()

  let query = supabase.from('materials').select('id,title,file_type,created_at,file_name').order('created_at', { ascending: false }).limit(24)
  if (q) query = query.ilike('title', `%${q}%`)
  const { data: materials, error } = await query
  const filtered = (materials || []).filter(m => !type || type === 'all' ? true : (m.file_type || '').toLowerCase() === type || (type === 'foto' && ['png','jpg','jpeg','webp'].includes((m.file_type||'').toLowerCase())) || (type === 'teks' && ['txt','md','csv'].includes((m.file_type||'').toLowerCase())))

  const [{ data: attempts }, { data: latestRows }, { count: materialTotal }, { count: attemptTotal }] = await Promise.all([
    supabase.from('quiz_attempts').select('score,total,weak_topics,material_id').order('created_at', { ascending: false }).limit(50),
    supabase.from('materials').select('id,title,file_type,created_at,extracted_text').order('created_at', { ascending: false }).limit(12),
    supabase.from('materials').select('id', { count: 'exact', head: true }),
    supabase.from('quiz_attempts').select('id', { count: 'exact', head: true }),
  ])

  const latest = ((latestRows || []).find(m => (m.extracted_text || '').trim().length < 30) || (latestRows || [])[0] || null) as any
  const latestNeedsText = !!latest && (latest.extracted_text || '').trim().length < 30

  const weak = (attempts || []).find(a => a.total > 0 && (a.score / a.total) < 0.7)
  let weakMat: { id: string; title: string } | null = null
  if (weak) {
    const { data: wm } = await supabase.from('materials').select('id,title').eq('id', weak.material_id).maybeSingle()
    weakMat = wm || null
  }

  const scored = (attempts || []).filter(a => a.total > 0)
  const avgScore = scored.length
    ? Math.round(scored.reduce((acc, a) => acc + (a.score / a.total) * 100, 0) / scored.length)
    : null

  const cats = [
    { key: '', label: 'Semua', color: '#7966B3', mark: 'Semua' },
    { key: 'pdf', label: 'PDF', color: '#D9534F', mark: 'PDF' },
    { key: 'pptx', label: 'PPT', color: '#E58A3B', mark: 'PPT' },
    { key: 'docx', label: 'DOCX', color: '#3F7CB8', mark: 'DOC' },
    { key: 'foto', label: 'Foto', color: '#3F9B7A', mark: 'Foto' },
    { key: 'teks', label: 'Teks', color: '#8A6D5E', mark: 'Aa' },
  ]

  return (
    <div>
      <div style={{ paddingBottom: 18 }}>
        <h1 style={{ fontSize: 34, lineHeight: 1.15, margin: 0, color: 'var(--tx)' }}>Selamat datang, {name || 'Teman'}!</h1>
        <p style={{ marginTop: 6, color: 'var(--mu)', fontSize: 18 }}>Mau belajar apa hari ini?</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', background: 'linear-gradient(120deg,#EFE9FB,#FBE5E1)', marginBottom: 16 }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: 24, margin: 0, color: 'var(--tx)' }}>Mulai dari materi kuliahmu</h2>
          <p className="sub">Unggah PDF, PPT, DOCX, teks, atau foto catatan. Ringkasan, kuis, dan flashcard dibuat hanya dari materimu.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="cb" href="/app/upload" style={{ marginTop: 0 }}>Unggah materi baru</Link>
          <Link className="cb w" href="/app/library" style={{ marginTop: 0 }}>Buka pustaka</Link>
        </div>
      </div>

      {latest && (
        <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: colorFor(latest.file_type), color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 12, flex: 'none' }}>
              {(latest.file_type || 'FILE').slice(0, 4).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <p className="small" style={{ fontWeight: 700 }}>Lanjutkan belajar</p>
              <p style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 700, color: 'var(--tx)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{latest.title}</p>
              <p className="small">{latestNeedsText ? 'Teks materi masih perlu dicek sebelum fitur AI bisa dipakai.' : `Ditambahkan ${fmtDate(latest.created_at)}`}</p>
            </div>
          </div>
          <Link className="cb" href={`/app/material/${latest.id}${latestNeedsText ? '' : '?tab=ringkasan'}`} style={{ marginTop: 0 }}>{latestNeedsText ? 'Cek materi' : 'Lanjutkan'}</Link>
        </div>
      )}

      <div className="g3" style={{ marginTop: 0, marginBottom: 18 }}>
        <div className="kpi"><span>Materi tersimpan</span><b>{materialTotal ?? 0}</b></div>
        <div className="kpi"><span>Kuis dikerjakan</span><b>{attemptTotal ?? 0}</b></div>
        <div className="kpi"><span>Rata-rata skor (terbaru)</span><b>{avgScore === null ? '—' : `${avgScore}%`}</b></div>
      </div>

      <form className="top" style={{ marginBottom: 6 }}>
        <div className="sr" style={{ minHeight: 52 }}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input name="q" defaultValue={q} placeholder="Cari materi atau topik" />
          {type ? <input type="hidden" name="type" value={type} /> : null}
        </div>
        <button className="gb" type="submit" style={{ minHeight: 52 }}>Cari</button>
      </form>

      {error && <div className="warn" style={{ margin: '12px 0' }}>Tidak bisa memuat data. Pastikan <code>supabase/schema.sql</code> sudah dijalankan. <span className="small">({error.message})</span></div>}

      <div style={{ padding: '22px 0' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', overflowX: 'auto', paddingBottom: 6 }}>
          {cats.map(c => {
            const active = (type || '') === c.key
            return (
              <Link key={c.label} href={c.key ? `/app?type=${encodeURIComponent(c.key)}${q ? `&q=${encodeURIComponent(q)}` : ''}` : (q ? `/app?q=${encodeURIComponent(q)}` : '/app')} style={{ width: 68, textDecoration: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                <div style={{ width: 42, height: 52, borderRadius: '6px 10px 10px 6px', background: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', boxShadow: active ? '0 0 0 3px var(--cl), var(--sh)' : 'var(--sh)' }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, background: 'rgba(0,0,0,.14)', borderRadius: '6px 0 0 6px' }} />
                  <span style={{ color: '#fff', fontSize: 11, fontWeight: 700 }}>{c.mark}</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: active ? 700 : 500, color: active ? 'var(--tx)' : 'var(--mu)' }}>{c.label}</span>
              </Link>
            )
          })}
        </div>
      </div>

      <div className="sec" style={{ margin: '0 0 14px' }}>
        <div>
          <h2 style={{ fontSize: 26 }}>Materi kamu</h2>
          <p className="sub">{filtered.length > 0 ? `${filtered.length} materi${q || type ? ' cocok' : ' terbaru'} ditampilkan.` : 'Pilih materi untuk mulai belajar.'}</p>
        </div>
      </div>

      {!filtered || filtered.length === 0 ? (
        <div className="empty">
          <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>{q || type ? 'Tidak ada materi yang cocok.' : 'Belum ada materi'}</p>
          <p style={{ marginTop: 6 }}>{q || type ? 'Coba kata kunci atau kategori lain.' : 'Unggah PDF, PPT, DOCX, teks, atau foto catatan untuk mulai belajar.'}</p>
          {q || type
            ? <Link className="cb w" href="/app" style={{ marginTop: 16 }}>Reset pencarian</Link>
            : <Link className="cb" href="/app/upload" style={{ marginTop: 16 }}>Unggah materi pertama</Link>}
        </div>
      ) : (
        <div className="shelf">
          <Link className="bkw add" href="/app/upload">
            <div className="bk"><span className="pl">+</span></div>
            <b>Tambah materi</b>
            <small>PDF, PPT, DOCX, foto</small>
          </Link>
          {filtered.map(m => (
            <Link key={m.id} className="bkw" href={`/app/material/${m.id}`}>
              <div className="bk" style={{ ["--c" as any]: colorFor(m.file_type), ["--d" as any]: "rgba(0,0,0,.18)" }}>
                <span className="f">{(m.file_type || 'FILE').toUpperCase()}</span>
                <b>{m.title.length > 34 ? m.title.slice(0, 32) + '...' : m.title}</b>
              </div>
              <b>{m.title.length > 28 ? m.title.slice(0, 26) + '...' : m.title}</b>
              <small>{fmtDate(m.created_at)}</small>
            </Link>
          ))}
        </div>
      )}

      <div style={{ marginTop: 28 }}>
        <div className="card white" style={{ display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 54, height: 54, borderRadius: 16, background: 'var(--cl)', color: 'var(--co)', display: 'grid', placeItems: 'center', flex: 'none' }}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5l3 3"/><circle cx="12" cy="12" r="9"/></svg>
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 20, margin: 0, color: 'var(--tx)' }}>{weakMat ? `${weakMat.title} perlu diulang` : 'Belum ada materi yang perlu diulang'}</p>
              <p className="muted" style={{ marginTop: 4 }}>{weakMat ? 'Ada topik yang masih lemah dari kuis terakhir. Buka materi, lalu ulangi kuisnya.' : 'Kerjakan kuis dulu, nanti topik yang perlu diulang akan muncul di sini.'}</p>
            </div>
          </div>
          {weakMat ? <Link className="cb" href={`/app/material/${weakMat.id}`} style={{ marginTop: 0 }}>Buka materi</Link> : <Link className="cb w" href="/app/upload" style={{ marginTop: 0 }}>Unggah materi</Link>}
        </div>
      </div>
    </div>
  )
}
