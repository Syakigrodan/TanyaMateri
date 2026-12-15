import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/AppShell'
import { ToastProvider } from '@/components/ui/Toast'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // best-effort profile name
  let name = (user.user_metadata?.name as string) || ''
  if (!name) {
    const { data: profile } = await supabase.from('profiles').select('name').eq('id', user.id).maybeSingle()
    name = profile?.name || ''
  }

  return (
    <ToastProvider>
      <AppShell name={name} email={user.email || ''}>{children}</AppShell>
    </ToastProvider>
  )
}
