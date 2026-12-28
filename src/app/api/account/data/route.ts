import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const confirm = String(body?.confirm || '').trim()
    if (confirm !== 'HAPUS DATA') {
      return NextResponse.json({ error: 'Ketik HAPUS DATA untuk konfirmasi.' }, { status: 400 })
    }

    const paths = new Set<string>()
    const { data: materials } = await supabase.from('materials').select('id,storage_path').eq('user_id', user.id)
    for (const m of materials || []) {
      if (m?.storage_path) paths.add(String(m.storage_path))
    }
    try {
      const { data: assetFolders } = await supabase.storage.from('materials').list(`${user.id}/__assets`, { limit: 1000 })
      for (const folder of assetFolders || []) {
        if (!folder?.name) continue
        const prefix = `${user.id}/__assets/${folder.name}`
        const { data: files } = await supabase.storage.from('materials').list(prefix, { limit: 1000 })
        for (const f of files || []) {
          if (f?.name) paths.add(`${prefix}/${f.name}`)
        }
      }
    } catch {}

    if (paths.size > 0) {
      const arr = Array.from(paths)
      // remove in chunks
      for (let i = 0; i < arr.length; i += 100) {
        const chunk = arr.slice(i, i + 100)
        const { error } = await supabase.storage.from('materials').remove(chunk)
        if (error) console.error('delete data storage error:', error.message)
      }
    }

    const { error } = await supabase.from('materials').delete().eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message || 'Gagal menghapus data belajar.' }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus data belajar.' }, { status: 500 })
  }
}
