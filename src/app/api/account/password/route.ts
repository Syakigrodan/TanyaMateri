import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const password = String(body?.password || '')
    const confirm = String(body?.confirm || '')
    if (password.length < 8) return NextResponse.json({ error: 'Kata sandi baru minimal 8 karakter.' }, { status: 400 })
    if (password !== confirm) return NextResponse.json({ error: 'Konfirmasi kata sandi tidak cocok.' }, { status: 400 })

    const { error } = await supabase.auth.updateUser({ password })
    if (error) return NextResponse.json({ error: error.message || 'Gagal mengganti kata sandi.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal mengganti kata sandi.' }, { status: 500 })
  }
}
