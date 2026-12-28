'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import {
  BookOpen,
  Library,
  BarChart3,
  User,
  LogOut,
  Plus,
  Search,
} from 'lucide-react'
import { Logo } from '@/components/Mark'
import { ThemeToggle } from '@/components/ThemeToggle'
import { SplashOverlay } from '@/components/SplashOverlay'
import { FloatingAssistant } from '@/components/FloatingAssistant'
import { CommandPalette } from '@/components/CommandPalette'

type Props = {
  name: string
  email: string
  children: React.ReactNode
}

const nav = [
  { href: '/app', label: 'Beranda', icon: BookOpen },
  { href: '/app/library', label: 'Pustaka', icon: Library },
  { href: '/app/progress', label: 'Progres', icon: BarChart3 },
  { href: '/app/profile', label: 'Profil', icon: User },
]

export function AppShell({ name, email, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  async function logout() {
    setBusy(true)
    setLeaving(true)
    // let the overlay paint before auth/network work
    await new Promise((r) => setTimeout(r, 60))
    const supabase = createClient()
    await supabase.auth.signOut()
    await new Promise((r) => setTimeout(r, 550))
    router.replace('/')
    router.refresh()
  }

  function isOn(href: string) {
    if (href === '/app') {
      return (
        pathname === '/app' ||
        pathname.startsWith('/app/material') ||
        pathname.startsWith('/app/upload')
      )
    }
    return pathname === href || pathname.startsWith(href + '/')
  }

  const initial = (name || email || 'U').trim()[0]?.toUpperCase() || 'U'

  return (
    <div className="min-h-screen bg-bg text-ink md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <SplashOverlay show={leaving} message="Sampai jumpa lagi..." />
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-surface px-4 py-5 md:flex">
        <div className="mb-6 px-1">
          <Link href="/app" className="inline-flex no-underline" aria-label="Beranda TanyaMateri">
            <Logo size={36} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="mb-4 flex items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 py-2 text-xs text-muted transition-colors hover:border-accent/50 hover:text-ink"
        >
          <span className="inline-flex items-center gap-2">
            <Search size={14} strokeWidth={1.8} aria-hidden="true" />
            Cari cepat...
          </span>
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted">
            Ctrl K
          </kbd>
        </button>

        <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
          {nav.map((item) => {
            const active = isOn(item.href)
            const IconComp = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium no-underline transition-colors duration-[var(--dur-fast)] ${
                  active
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-surface-alt hover:text-ink'
                }`}
              >
                <IconComp size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="mt-6">
          <Link
            href="/app/upload"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white no-underline shadow-sm transition-colors duration-[var(--dur-fast)] hover:bg-accent-hover"
          >
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            Materi baru
          </Link>
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
                aria-hidden="true"
              >
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{name || 'Pengguna'}</p>
                <p className="truncate text-xs text-muted">{email}</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={busy}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors duration-[var(--dur-fast)] hover:bg-surface-alt hover:text-ink disabled:opacity-50"
          >
            <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>{busy ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur sm:px-4 sm:py-3 md:hidden">
        <Link href="/app" className="inline-flex shrink-0 no-underline" aria-label="Beranda TanyaMateri">
          <Logo size={28} />
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Pencarian cepat"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:bg-surface-alt hover:text-ink"
          >
            <Search size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={logout}
            disabled={busy}
            aria-label="Keluar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:bg-surface-alt hover:text-ink disabled:opacity-50"
          >
            <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="min-w-0 px-4 pb-24 pt-5 sm:px-5 md:px-8 md:pb-10 md:pt-8">
        <div key={pathname} className="tm-page-enter">
          {children}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-surface/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden"
        aria-label="Navigasi utama"
      >
        {nav.map((item) => {
          const active = isOn(item.href)
          const IconComp = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 rounded-md px-2 py-2 text-[11px] font-medium no-underline transition-colors ${
                active ? 'text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              <IconComp size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <FloatingAssistant />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
