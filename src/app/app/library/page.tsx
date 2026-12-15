import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function fmtDate(s: string) {
  try { return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' }
}
function colorFor(t?: string | null) {
  const m: Record<string, string> = { pdf: '#D9534F', pptx: '#7966B3', ppt: '#7966B3', docx: '#2F9C8E', txt: '#52708F', md: '#52708F', png: '#F2A540', jpg: '#F2A540', jpeg: '#F2A540', webp: '#F2A540' }
  return m[(t || '').toLowerCase()] || '#7966B3'
}

export default async function LibraryPage({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = await createClient()
  const q = (searchParams?.q || '').trim()
  let query = supabase.from('materials').select('id,title,file_type,file_name,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(100)
  if (q) query = query.ilike('title', `%${q}%`)
  const { data: materials, error, count } = await query
  const total = count ?? materials?.length ?? 0
  const shown = materials?.length ?? 0

  return (
    <div>
      <div className="sec" style={{ marginTop: 0 }}>
        <div>
          <h2 style={{ fontSize: 28 }}>Pustaka materi</h2>
          <p className="sub">
            {error
              ? 'Semua materi yang pernah kamu unggah.'
              : q
                ? `${total} materi cocok dengan "${q}".`
                : `${total} materi tersimpan${shown < total ? `, menampilkan ${shown} terbaru` : ''}.`}
          </p>
        </div>
        <Link className="cb sm" href="/app/upload">+ Unggah</Link>
      </div>

      <form className="top" style={{ marginBottom: 18 }}>
        <div className="sr" style={{ maxWidth: 520 }}>
          <span style={{ fontWeight: 700 }}>Cari</span>
          <input name="q" defaultValue={q} placeholder="Cari nama materi..." />
        </div>
        <button className="cb sm" type="submit" style={{ marginTop: 0 }}>Cari</button>
        {q && <Link className="cb sm w" href="/app/library" style={{ marginTop: 0 }}>Reset</Link>}
      </form>

      {error && <div className="warn" style={{ marginBottom: 16 }}>Gagal memuat pustaka: {error.message}</div>}

      {!materials || materials.length === 0 ? (
        <div className="empty">
          <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>{q ? 'Tidak ada materi yang cocok.' : 'Pustaka masih kosong.'}</p>
          <p style={{ marginTop: 6 }}>{q ? 'Coba kata kunci lain.' : 'Unggah materi pertamamu untuk mulai.'}</p>
          {!q && <Link className="cb" href="/app/upload" style={{ marginTop: 16 }}>Unggah materi</Link>}
        </div>
      ) : (
        <div className="list">
          {materials.map(m => (
            <Link key={m.id} className="mrow" href={`/app/material/${m.id}`}>
              <div className="ic" style={{ background: colorFor(m.file_type) }}>{(m.file_type || 'FILE').slice(0, 4).toUpperCase()}</div>
              <div className="meta">
                <b>{m.title}</b>
                <small>{m.file_name || 'Tanpa file'} · {fmtDate(m.created_at)}</small>
              </div>
              <div className="act"><span className="badge">Buka</span></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
