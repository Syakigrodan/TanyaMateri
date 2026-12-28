'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton({ className, onBeforeLogout }: { className?: string; onBeforeLogout?: () => void }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function logout() {
    setBusy(true)
    onBeforeLogout?.()
    // allow the splash/transition to paint before auth/network work
    await new Promise((r) => setTimeout(r, 60))
    const supabase = createClient()
    await supabase.auth.signOut()
    await new Promise((r) => setTimeout(r, 550))
    router.replace('/')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className={
        className ??
        'inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-alt disabled:opacity-50'
      }
    >
      <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
      <span>{busy ? 'Keluar...' : 'Keluar'}</span>
    </button>
  )
}
