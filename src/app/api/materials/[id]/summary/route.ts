import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, extractJson, friendlyAiError } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))
    const depth = String(body?.depth || 'sedang') // singkat | sedang | lengkap
    const format = String(body?.format || 'paragraf_poin') // paragraf_poin | poin | peta_konsep

    const text = clampMaterialText(material.extracted_text, 14000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk diringkas.' }, { status: 400 })

    const depthGuide =
      depth === 'singkat' ? 'Buat ringkasan singkat tapi tetap jelas (sekitar 1-2 paragraf).'
      : depth === 'lengkap' ? 'Buat ringkasan lengkap dan detail (3-6 paragraf/penjelasan), jangan terlalu pendek. Jelaskan konsep penting, hubungan antar topik, dan poin penting dengan cukup rinci.'
      : 'Buat ringkasan sedang (2-4 paragraf) yang jelas dan mudah dipahami.'

    const formatGuide =
      format === 'poin' ? 'Fokus pada daftar poin utama yang terstruktur. Field "ringkasan" boleh berupa pengantar singkat.'
      : format === 'peta_konsep' ? 'Buat field "ringkasan" sebagai peta konsep berbentuk teks terstruktur (Topik -> subtopik -> poin penting). Gunakan baris baru agar mudah dibaca.'
      : 'Buat field "ringkasan" berupa paragraf penjelasan + alur yang mudah dipahami, lalu dukung dengan poin_utama.'

    const poinCount = depth === 'singkat' ? '3-5' : depth === 'lengkap' ? '6-12' : '5-8'

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Jawab hanya berdasarkan materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat ringkasan belajar dari materi berikut.

Kembalikan JSON dengan format:
{"ringkasan":"...","poin_utama":["..."],"topik":["..."]}

Aturan:
- Bahasa Indonesia jelas dan mudah dipahami mahasiswa.
- ${depthGuide}
- ${formatGuide}
- poin_utama berisi ${poinCount} poin penting.
- topik berisi 3-8 nama topik utama.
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
      ringkasan: String(parsed?.ringkasan || out).slice(0, 8000),
      poin_utama: Array.isArray(parsed?.poin_utama) ? parsed.poin_utama.map((s: any) => String(s)).slice(0, 16) : [],
      topik: Array.isArray(parsed?.topik) ? parsed.topik.map((s: any) => String(s)).slice(0, 12) : [],
      meta: { depth, format },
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
