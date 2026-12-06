import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))
    const message = String(body?.message || '').trim()
    if (!message) return NextResponse.json({ error: 'Pesan kosong.' }, { status: 400 })
    if (message.length > 2000) return NextResponse.json({ error: 'Pesan terlalu panjang.' }, { status: 400 })

    const text = clampMaterialText(material.extracted_text, 14000)

    // load recent history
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

    // persist both messages
    await supabase.from('chat_messages').insert([
      { material_id: material.id, user_id: user.id, role: 'user', content: message },
      { material_id: material.id, user_id: user.id, role: 'assistant', content: reply },
    ])

    return NextResponse.json({ reply, provider })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menjawab.' }, { status: 500 })
  }
}
