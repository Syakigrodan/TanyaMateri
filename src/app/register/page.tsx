'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/Mark'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button, Card, CardBody, Field, Input } from '@/components/ui'
import { SplashOverlay } from '@/components/SplashOverlay'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.3-.98 2.402-2.083 3.143v2.615h3.365c1.968-1.812 3.104-4.484 3.104-7.658 0-.74-.067-1.45-.223-2.055Z"
      />
      <path
        fill="#34A853"
        d="M12.015 22c2.82 0 5.184-.936 6.909-2.264l-3.365-2.615c-.936.627-2.13.999-3.544.999-2.727 0-5.037-1.842-5.86-4.317H2.67v2.7A9.996 9.996 0 0 0 12.015 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.155 13.803A6.01 6.01 0 0 1 5.84 12c0-.625.108-1.232.315-1.803V7.497H2.67A9.996 9.996 0 0 0 1.6 12c0 1.614.386 3.141 1.07 4.503l3.485-2.7Z"
      />
      <path
        fill="#EA4335"
        d="M12.015 5.88c1.534 0 2.91.527 3.994 1.562l2.996-2.996C17.194 2.742 14.83 1.7 12.015 1.7A9.996 9.996 0 0 0 2.67 7.497l3.485 2.7c.823-2.475 3.133-4.317 5.86-4.317Z"
      />
    </svg>
  )
}

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [gLoading, setGLoading] = useState(false)
  const [entering, setEntering] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (password.length < 6) {
      setErr('Kata sandi minimal 6 karakter.')
      return
    }
    setLoading(true)
    try {
      const supabase = createClient()
      setEntering(true)
      await new Promise((r) => setTimeout(r, 80))
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (error) {
        setEntering(false)
        throw error
      }
      if (data.session) {
        await new Promise((r) => setTimeout(r, 550))
        router.replace('/app')
        router.refresh()
      } else {
        setEntering(false)
        router.push('/login?msg=check-email')
      }
    } catch (e: any) {
      setErr(e?.message || 'Gagal mendaftar.')
    } finally {
      setLoading(false)
    }
  }

  async function signUpGoogle() {
    setErr('')
    setGLoading(true)
    try {
      const supabase = createClient()
      const origin = window.location.origin
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent('/app')}` },
      })
      if (error) throw error
    } catch (e: any) {
      setErr(e?.message || 'Gagal mendaftar dengan Google.')
      setGLoading(false)
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-bg text-ink">
      <SplashOverlay show={entering} message="Membuka meja belajarmu..." />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline hover:text-ink"
        >
          <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Kembali ke beranda</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 pb-10 pt-2 sm:px-6 lg:px-10">
        <div className="tm-hero-enter grid w-full items-center gap-8 lg:grid-cols-[1fr_440px] lg:gap-12">
          <div className="hidden space-y-4 lg:block">
            <Logo size={42} />
            <h2 className="font-display text-3xl font-bold leading-snug text-ink">
              Mulai meja belajarmu dalam semenit.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Gratis untuk menyimpan materi kuliah, menghasilkan ringkasan, flashcard, kuis 4 tipe soal, dan berdiskusi dengan tutor materi.
            </p>
          </div>

          <Card className="mx-auto w-full max-w-[440px] shadow-md">
            <CardBody className="p-5 sm:p-8">
              <div className="mb-5 flex justify-center lg:hidden">
                <Logo size={34} />
              </div>

              <h1 className="font-display text-2xl font-bold text-ink">Buat akun</h1>
              <p className="mt-1 text-sm text-muted">
                Gratis. Simpan materi dan progres belajarmu.
              </p>

              {err && (
                <div
                  role="alert"
                  className="mt-4 rounded-md border border-[var(--danger)]/30 bg-surface-alt px-3.5 py-2.5 text-sm text-[var(--danger)]"
                >
                  {err}
                </div>
              )}

              <div className="mt-5 sm:mt-6">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={signUpGoogle}
                  loading={gLoading}
                  disabled={loading}
                >
                  <GoogleIcon />
                  {gLoading ? 'Mengalihkan ke Google...' : 'Daftar dengan Google'}
                </Button>
              </div>

              <div className="my-5 flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-border" />
                <span>atau daftar dengan email</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={onSubmit} className="space-y-4">
                <Field label="Nama">
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama kamu"
                    autoComplete="name"
                    required
                  />
                </Field>
                <Field label="Email">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    autoComplete="email"
                    required
                  />
                </Field>
                <Field label="Kata sandi" hint="Minimal 6 karakter.">
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete="new-password"
                    required
                  />
                </Field>
                <Button
                  type="submit"
                  className="w-full"
                  loading={loading}
                  disabled={gLoading}
                >
                  {loading ? 'Memproses...' : 'Daftar'}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-muted">
                Sudah punya akun?{' '}
                <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">
                  Masuk
                </Link>
              </p>
            </CardBody>
          </Card>
        </div>
      </main>
    </div>
  )
}
