'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'

type Props = {
  name: string
  email: string
  children: React.ReactNode
}

const nav = [
  { href: '/app', label: 'Materi', icon: 'book' },
  { href: '/app/library', label: 'Pustaka', icon: 'lib' },
  { href: '/app/progress', label: 'Progres', icon: 'chart' },
]

function Icon({ name }: { name: string }) {
  const common = { className: 'i', viewBox: '0 0 24 24', 'aria-hidden': true as const }
  if (name === 'book') return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20"/></svg>
  if (name === 'lib') return <svg {...common}><path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/><circle cx="7" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="18" r="1" fill="currentColor" stroke="none"/></svg>
  if (name === 'chart') return <svg {...common}><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20v-12"/></svg>
  if (name === 'user') return <svg {...common}><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></svg>
  if (name === 'out') return <svg {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
  if (name === 'plus') return <svg {...common}><path d="M12 5v14"/><path d="M5 12h14"/></svg>
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>
}

export function AppShell({ name, email, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const initial = (name || email || 'U').trim()[0]?.toUpperCase() || 'U'

  async function logout() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  function isOn(href: string) {
    if (href === '/app') return pathname === '/app' || pathname.startsWith('/app/material') || pathname.startsWith('/app/upload')
    return pathname === href || pathname.startsWith(href + '/')
  }

  return (
    <div className="app">
      <aside className="rail">
        <Link className="av" href="/app/profile" aria-label="Profil" title={name || email}>{initial}</Link>
        {nav.map(item => (
          <Link key={item.href + item.label} className={`rn ${isOn(item.href) ? 'on' : ''}`} href={item.href}>
            <span className="c"><Icon name={item.icon} /></span>{item.label}
          </Link>
        ))}
        <div style={{ flex: 1 }} />
        <Link className={`rn ${isOn('/app/profile') ? 'on' : ''}`} href="/app/profile">
          <span className="c"><Icon name="user" /></span>Profil
        </Link>
        <button className="rn out" onClick={logout} disabled={busy} type="button">
          <span className="c"><Icon name="out" /></span>{busy ? '...' : 'Keluar'}
        </button>
      </aside>

      <main className="main">
        {children}
      </main>

      <aside className="chat">
        <div className="ch">
          <h3 style={{ color: 'var(--tx)', fontSize: 28 }}>Tanya tutor</h3>
          <div className="dots" aria-hidden="true"><i /></div>
        </div>
        <div className="ctx">
          <div><b>Mode tanya tutor</b><span>Buka materi lalu pakai tab &quot;Tanya Tutor&quot; untuk bertanya berdasarkan isi materi.</span></div>
        </div>
        <div className="msgs" style={{ paddingTop: 18 }}>
          <div className="msg ai">Halo! Setelah kamu membuka materi, aku bisa menjawab pertanyaan hanya dari isi materi itu.</div>
          <div className="msg ai">Contoh: &quot;Jelaskan bagian ini dengan lebih sederhana.&quot;</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
          <Link className="badge" href="/app/upload" style={{ textDecoration: 'none' }}>Unggah materi</Link>
          <Link className="badge" href="/app/library" style={{ textDecoration: 'none' }}>Buka pustaka</Link>
        </div>
        <div className="comp" style={{ marginTop: 'auto' }}>
          <textarea placeholder="Buka materi untuk mulai bertanya..." disabled style={{ opacity: .7 }} />
          <button className="send" type="button" disabled aria-label="Kirim">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg>
          </button>
        </div>
        <div className="small" style={{ marginTop: 10 }}>Masuk sebagai <b>{email}</b></div>
      </aside>
    </div>
  )
}
