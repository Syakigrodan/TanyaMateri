import Link from 'next/link'
import { BookOpen, Upload, Library, BarChart3, ArrowUpRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Badge, Card, CardBody, Icon } from '@/components/ui'
import { ProfileSettings } from '@/components/ProfileSettings'

export const dynamic = 'force-dynamic'

const QUICK_LINKS = [
  {
    href: '/app',
    title: 'Beranda materi',
    desc: 'Lihat materi terbaru dan lanjutkan belajar.',
    icon: BookOpen,
  },
  {
    href: '/app/upload',
    title: 'Unggah materi',
    desc: 'Tambah PDF, PPT, DOCX, teks, atau foto catatan.',
    icon: Upload,
  },
  {
    href: '/app/library',
    title: 'Pustaka materi',
    desc: 'Cari dan kelola semua materi yang sudah kamu simpan.',
    icon: Library,
  },
  {
    href: '/app/progress',
    title: 'Progres belajar',
    desc: 'Pantau skor kuis dan topik yang perlu diulang.',
    icon: BarChart3,
  },
]

export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const metaName = (user?.user_metadata?.name as string) || (user?.user_metadata?.full_name as string) || ''
  let profileName = ''
  if (user?.id) {
    const { data: profile } = await supabase.from('profiles').select('name').eq('id', user.id).maybeSingle()
    profileName = (profile?.name as string) || ''
  }
  const name = (metaName || profileName || user?.email?.split('@')[0] || 'Pengguna').trim()
  const email = user?.email || '-'
  const initial = (name || email || 'U').trim()[0]?.toUpperCase() || 'U'
  const providerRaw = String((user?.app_metadata as any)?.provider || (user?.identities?.[0] as any)?.provider || '')
  const provider: 'google' | 'email' | 'other' = providerRaw === 'google' ? 'google' : providerRaw === 'email' ? 'email' : 'other'

  const { count: materialCount } = await supabase
    .from('materials')
    .select('id', { count: 'exact', head: true })
  const { count: attemptCount } = await supabase
    .from('quiz_attempts')
    .select('id', { count: 'exact', head: true })

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Profil</h1>
        <p className="mt-1 text-sm text-muted">
          Kelola akun, keamanan, preferensi tampilan, dan data belajarmu.
        </p>
      </div>

      {/* Account Card */}
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-xl font-bold text-accent"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold text-ink">{name}</p>
              <p className="truncate text-sm text-muted">{email}</p>
              <p className="mt-1 text-xs text-muted">Masuk dengan: <span className="font-medium text-ink">{provider === 'google' ? 'Google' : provider === 'email' ? 'Email' : 'Akun terhubung'}</span></p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Theme & Stats */}
      <div className="tm-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-muted">Materi tersimpan</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{materialCount ?? 0}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-muted">Kuis dikerjakan</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{attemptCount ?? 0}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Status akun</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink">Aktif</p>
            </div>
            <Badge tone="success">Terhubung</Badge>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">Tema tampilan</p>
              <p className="mt-1 text-sm font-medium text-ink">Terang / Gelap</p>
            </div>
            <ThemeToggle />
          </CardBody>
        </Card>
      </div>

      <ProfileSettings initialName={name} email={email} provider={provider} />

      <p className="text-xs text-muted">
        Materi dan riwayat kuis bersifat pribadi dan hanya dapat diakses dari akun ini.
      </p>

      {/* Quick links */}
      <section className="space-y-3" aria-labelledby="akses-cepat-heading">
        <h2 id="akses-cepat-heading" className="font-display text-2xl font-bold text-ink">
          Akses cepat
        </h2>
        <div className="tm-stagger grid gap-3.5 sm:grid-cols-2">
          {QUICK_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="group block no-underline">
              <Card className="h-full transition-all duration-[var(--dur-fast)] group-hover:-translate-y-0.5 group-hover:border-accent/50 group-hover:shadow-md">
                <CardBody className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-alt text-accent">
                      <Icon icon={item.icon} size={18} />
                    </div>
                    <div>
                      <p className="font-display text-base font-semibold text-ink group-hover:text-accent">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{item.desc}</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.8}
                    className="shrink-0 text-muted group-hover:text-accent"
                    aria-hidden="true"
                  />
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
