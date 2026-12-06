import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, extractJson } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek.' }, { status: 400 })

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Jawab hanya berdasarkan materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat ringkasan belajar dari materi berikut.\n\nKembalikan JSON dengan format:\n{"ringkasan":"paragraf singkat 2-4 kalimat","poin_utama":["..."],"topik":["..."]}\n\nAturan:\n- Bahasa Indonesia jelas dan mudah dipahami mahasiswa.\n- poin_utama berisi 4-8 poin penting.\n- topik berisi 2-6 nama topik utama.\n- Jangan mengarang di luar materi.\n\nMATERI:\n${text}`
      }],
      json: true,
      temperature: 0.3,
    })

    let summary: any
    try { summary = extractJson<any>(out) } catch { summary = { ringkasan: out, poin_utama: [], topik: [] } }
    if (!summary.ringkasan && typeof summary === 'string') summary = { ringkasan: summary, poin_utama: [], topik: [] }
    summary.poin_utama = Array.isArray(summary.poin_utama) ? summary.poin_utama : []
    summary.topik = Array.isArray(summary.topik) ? summary.topik : []

    const { error } = await supabase.from('summaries').insert({
      material_id: material.id,
      user_id: user.id,
      content: summary,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ summary, provider })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal membuat ringkasan.' }, { status: 500 })
  }
}
