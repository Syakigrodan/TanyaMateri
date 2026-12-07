'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton({ className = 'cb w' }: { className?: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  async function logout() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }
  return <button type="button" className={className} onClick={logout} disabled={busy} style={{ marginTop: 0 }}>{busy ? 'Keluar...' : 'Keluar'}</button>
}