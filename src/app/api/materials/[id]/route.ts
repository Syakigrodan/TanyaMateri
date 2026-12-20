import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const title = String(body?.title || '').trim()
    if (!title) return NextResponse.json({ error: 'Nama set belajar tidak boleh kosong.' }, { status: 400 })
    if (title.length > 120) return NextResponse.json({ error: 'Nama set belajar terlalu panjang (maks 120 karakter).' }, { status: 400 })

    const { data, error } = await supabase
      .from('materials')
      .update({ title })
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select('id,title')
      .single()
    if (error || !data) return NextResponse.json({ error: error?.message || 'Gagal memperbarui nama.' }, { status: 500 })
    return NextResponse.json({ ok: true, title: data.title })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal memperbarui nama.' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: material, error: findErr } = await supabase
      .from('materials')
      .select('id,user_id,storage_path')
      .eq('id', params.id)
      .single()

    if (findErr || !material) return NextResponse.json({ error: 'Materi tidak ditemukan.' }, { status: 404 })
    if (material.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // best-effort storage cleanup
    if (material.storage_path) {
      const { error: storageErr } = await supabase.storage.from('materials').remove([material.storage_path])
      if (storageErr) console.error('Storage remove error:', storageErr.message)
    }

    const { error } = await supabase.from('materials').delete().eq('id', params.id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus materi.' }, { status: 500 })
  }
}