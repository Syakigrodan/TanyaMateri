import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, extractJson, friendlyAiError } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk diringkas.' }, { status: 400 })

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Jawab hanya berdasarkan materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat ringkasan belajar dari materi berikut.

Kembalikan JSON dengan format:
{"ringkasan":"paragraf singkat 2-4 kalimat","poin_utama":["..."],"topik":["..."]}

Aturan:
- Bahasa Indonesia jelas dan mudah dipahami mahasiswa.
- poin_utama berisi 4-8 poin penting.
- topik berisi 2-6 nama topik utama.
- Jangan mengarang di luar materi.

MATERI:
${text}`
      }],
      json: true,
      temperature: 0.3,
    })

    let parsed: any = {}
    try { parsed = extractJson<any>(out) } catch { parsed = {} }
    const content = {
      ringkasan: String(parsed?.ringkasan || out).slice(0, 4000),
      poin_utama: Array.isArray(parsed?.poin_utama) ? parsed.poin_utama.map((s: any) => String(s)).slice(0, 10) : [],
      topik: Array.isArray(parsed?.topik) ? parsed.topik.map((s: any) => String(s)).slice(0, 10) : [],
    }
    if (!content.ringkasan || content.ringkasan.length < 10) {
      return NextResponse.json({ error: 'AI gagal membuat ringkasan yang valid. Coba lagi.' }, { status: 500 })
    }

    const { data, error } = await supabase.from('summaries').insert({
      material_id: material.id,
      user_id: user.id,
      content,
    }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ summary: content, id: data.id, provider })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}
