import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, friendlyAiError } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, material } = ctx
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id,role,content,created_at')
      .eq('material_id', material.id)
      .order('created_at', { ascending: true })
      .limit(50)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ messages: data || [], material: { id: material.id, title: material.title } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal memuat chat.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))
    const message = String(body?.message || '').trim()
    if (!message) return NextResponse.json({ error: 'Pesan kosong.' }, { status: 400 })
    if (message.length > 2000) return NextResponse.json({ error: 'Pesan terlalu panjang (maks 2000 karakter).' }, { status: 400 })

    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dijadikan konteks tanya jawab.' }, { status: 400 })

    const { data: history } = await supabase
      .from('chat_messages')
      .select('role,content')
      .eq('material_id', material.id)
      .order('created_at', { ascending: true })
      .limit(20)

    const msgs = [
      ...(history || []).map((m: any) => ({ role: m.role as 'user' | 'assistant', content: String(m.content) })),
      { role: 'user' as const, content: message },
    ]

    const { text: reply, provider } = await generate({
      system: `Kamu adalah Tutor AI TanyaMateri. Jawab pertanyaan pengguna HANYA berdasarkan materi yang diberikan.
Aturan:
- Gunakan Bahasa Indonesia yang jelas dan ramah.
- Jika jawaban tidak ada di materi, katakan dengan jujur bahwa hal itu tidak ada di materi, lalu arahkan ke topik yang ada.
- Jangan mengarang fakta di luar materi.
- Boleh memberi contoh sederhana untuk menjelaskan, tapi tetap sesuai konteks materi.
- Jawaban ringkas, terstruktur, dan mudah dipahami.

MATERI:
${text}`,
      messages: msgs,
      temperature: 0.4,
    })

    const safeReply = (reply || '').trim() || 'Maaf, saya tidak bisa menghasilkan jawaban saat ini. Coba lagi.'
    const { error: insErr } = await supabase.from('chat_messages').insert([
      { material_id: material.id, user_id: user.id, role: 'user', content: message },
      { material_id: material.id, user_id: user.id, role: 'assistant', content: safeReply },
    ])
    if (insErr) console.error('chat insert error', insErr.message)

    return NextResponse.json({ reply: safeReply, provider })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}


export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const { error } = await supabase.from('chat_messages').delete().eq('material_id', material.id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus riwayat chat.' }, { status: 500 })
  }
}
