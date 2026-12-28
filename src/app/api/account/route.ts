import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

export async function PATCH(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const name = String(body?.name ?? '').trim()
    if (!name) return NextResponse.json({ error: 'Nama tidak boleh kosong.' }, { status: 400 })
    if (name.length > 80) return NextResponse.json({ error: 'Nama terlalu panjang (maks 80 karakter).' }, { status: 400 })

    const { error: authErr } = await supabase.auth.updateUser({ data: { name } })
    if (authErr) return NextResponse.json({ error: authErr.message || 'Gagal memperbarui nama.' }, { status: 500 })

    const { error: profileErr } = await supabase.from('profiles').upsert({ id: user.id, name })
    if (profileErr) {
      // fallback for schemas that require created_at/defaults or limited columns
      const msg = profileErr.message || 'Gagal memperbarui profil.'
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    return NextResponse.json({ ok: true, name })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal memperbarui profil.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const confirm = String(body?.confirm || '').trim()
    if (confirm !== 'HAPUS') {
      return NextResponse.json({ error: 'Ketik HAPUS untuk konfirmasi penghapusan akun.' }, { status: 400 })
    }

    // Best-effort cleanup of storage files owned by this user (storage_path + extracted image assets)
    const paths = new Set<string>()
    const { data: materials } = await supabase.from('materials').select('id,storage_path').eq('user_id', user.id)
    for (const m of materials || []) {
      if (m?.storage_path) paths.add(String(m.storage_path))
    }
    // list extracted image assets under <userId>/__assets/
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
    } catch {
      // ignore storage listing errors
    }
    if (paths.size > 0) {
      const { error: storageErr } = await supabase.storage.from('materials').remove(Array.from(paths))
      if (storageErr) console.error('Account delete storage cleanup error:', storageErr.message)
    }

    // DB rows will cascade from auth user deletion via FKs; also delete materials explicitly as a fallback
    await supabase.from('materials').delete().eq('user_id', user.id)

    const admin = createAdminClient()
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id)
    if (delErr) return NextResponse.json({ error: delErr.message || 'Gagal menghapus akun.' }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus akun.' }, { status: 500 })
  }
}
