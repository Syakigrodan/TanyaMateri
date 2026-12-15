import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { LogoutButton } from '@/components/LogoutButton'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const name = (user?.user_metadata?.name as string) || (user?.email?.split('@')[0] ?? 'Pengguna')
  const email = user?.email || '-'
  const initial = (name || email || 'U').trim()[0]?.toUpperCase() || 'U'

  const { count: materialCount } = await supabase.from('materials').select('id', { count: 'exact', head: true })
  const { count: attemptCount } = await supabase.from('quiz_attempts').select('id', { count: 'exact', head: true })

  return (
    <div>
      <div className="sec" style={{ marginTop: 0 }}>
        <div>
          <h2 style={{ fontSize: 28 }}>Profil</h2>
          <p className="sub">Kelola akun dan akses cepat ke aktivitas belajarmu.</p>
        </div>
      </div>

      <div className="card white" style={{ display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'var(--cl)', color: 'var(--co)', display: 'grid', placeItems: 'center', fontSize: 26, fontWeight: 800, flex: 'none' }}>
            {initial}
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 800, color: 'var(--tx)' }}>{name}</p>
            <p className="muted" style={{ marginTop: 4 }}>{email}</p>
          </div>
        </div>
        <LogoutButton className="cb w" />
      </div>

      <div className="stt" style={{ marginTop: 18 }}>
        <div><b>{materialCount ?? 0}</b>Materi tersimpan</div>
        <div><b>{attemptCount ?? 0}</b>Kuis dikerjakan</div>
        <div><b>Aktif</b>Status akun</div>
      </div>
      <p className="note" style={{ marginTop: 0 }}>Materi dan riwayat kuis hanya bisa diakses dari akun ini.</p>

      <div className="sec">
        <div>
          <h2 style={{ fontSize: 24 }}>Akses cepat</h2>
          <p className="sub">Lanjutkan aktivitas belajarmu.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <Link className="card white" href="/app" style={{ textDecoration: 'none', display: 'block' }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Beranda materi</p>
          <p className="muted" style={{ marginTop: 6 }}>Lihat materi terbaru dan lanjutkan belajar.</p>
        </Link>
        <Link className="card white" href="/app/upload" style={{ textDecoration: 'none', display: 'block' }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Unggah materi</p>
          <p className="muted" style={{ marginTop: 6 }}>Tambah PDF, PPT, DOCX, teks, atau foto catatan.</p>
        </Link>
        <Link className="card white" href="/app/library" style={{ textDecoration: 'none', display: 'block' }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Pustaka materi</p>
          <p className="muted" style={{ marginTop: 6 }}>Lihat semua materi yang sudah kamu simpan.</p>
        </Link>
        <Link className="card white" href="/app/progress" style={{ textDecoration: 'none', display: 'block' }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Progres belajar</p>
          <p className="muted" style={{ marginTop: 6 }}>Pantau skor kuis dan topik yang perlu diulang.</p>
        </Link>
      </div>
    </div>
  )
}