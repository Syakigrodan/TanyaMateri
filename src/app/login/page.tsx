'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Mark } from '@/components/Mark'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.3-.98 2.402-2.083 3.143v2.615h3.365c1.968-1.812 3.104-4.484 3.104-7.658 0-.74-.067-1.45-.223-2.055Z"/>
      <path fill="#34A853" d="M12.015 22c2.82 0 5.184-.936 6.909-2.264l-3.365-2.615c-.936.627-2.13.999-3.544.999-2.727 0-5.037-1.842-5.86-4.317H2.67v2.7A9.996 9.996 0 0 0 12.015 22Z"/>
      <path fill="#FBBC05" d="M6.155 13.803A6.01 6.01 0 0 1 5.84 12c0-.625.108-1.232.315-1.803V7.497H2.67A9.996 9.996 0 0 0 1.6 12c0 1.614.386 3.141 1.07 4.503l3.485-2.7Z"/>
      <path fill="#EA4335" d="M12.015 5.88c1.534 0 2.91.527 3.994 1.562l2.996-2.996C17.194 2.742 14.83 1.7 12.015 1.7A9.996 9.996 0 0 0 2.67 7.497l3.485 2.7c.823-2.475 3.133-4.317 5.86-4.317Z"/>
    </svg>
  )
}

function LoginForm() {
  const router = useRouter()
  const sp = useSearchParams()
  const next = sp.get('next') || '/app'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [gLoading, setGLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.push(next)
      router.refresh()
    } catch (e: any) {
      setErr(e?.message === 'Invalid login credentials' ? 'Email atau kata sandi salah.' : (e?.message || 'Gagal masuk.'))
    } finally {
      setLoading(false)
    }
  }

  async function signInGoogle() {
    setErr('')
    setGLoading(true)
    try {
      const supabase = createClient()
      const origin = window.location.origin
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
      })
      if (error) throw error
      // browser will redirect
    } catch (e: any) {
      setErr(e?.message || 'Gagal masuk dengan Google.')
      setGLoading(false)
    }
  }

  return (
    <main className="auth">
      <div className="lg">
        <div className="logo" style={{ justifyContent: 'center' }}>
          <Mark size={48} id="login-logo" />
          <span>TanyaMateri</span>
        </div>
        <h1>Masuk</h1>
        <p className="sub">Lanjutkan belajar dari materi yang sudah kamu simpan.</p>

        {sp.get('msg') === 'check-email' && <div className="okmsg on">Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk.</div>}
        {sp.get('msg') === 'auth-error' && <div className="err on">Gagal memproses masuk. Coba lagi.</div>}
        {err && <div className="err on">{err}</div>}

        <button type="button" className="gbtn" onClick={signInGoogle} disabled={gLoading || loading}>
          <GoogleIcon />
          {gLoading ? 'Mengalihkan ke Google...' : 'Lanjutkan dengan Google'}
        </button>

        <div className="or">atau masuk dengan email</div>

        <form onSubmit={onSubmit}>
          <label className="f"><span>Email</span>
            <input className="in" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" required />
          </label>
          <label className="f"><span>Kata sandi</span>
            <input className="in" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Kata sandi" autoComplete="current-password" required />
          </label>
          <button className="cb" type="submit" disabled={loading || gLoading} style={{ width: '100%', justifyContent: 'center', marginTop: 22 }}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="note">Belum punya akun? <Link href="/register">Daftar</Link></p>
        <p className="note"><Link href="/">← Kembali ke beranda</Link></p>
      </div>
    </main>
  )
}

export default function LoginPage() {
  return <Suspense fallback={<main className="auth"><div className="lg"><p className="sub">Memuat...</p></div></main>}><LoginForm /></Suspense>
}
