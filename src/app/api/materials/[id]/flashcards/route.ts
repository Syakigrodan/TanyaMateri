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
    const style = String(body?.style || 'istilah') // istilah | tanya_jawab | campuran
    const countRaw = Number(body?.count || 10)
    const count = Math.min(30, Math.max(4, Number.isFinite(countRaw) ? Math.round(countRaw) : 10))

    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat flashcard.' }, { status: 400 })

    const styleGuide =
      style === 'tanya_jawab' ? 'Buat kartu tanya-jawab: front berisi pertanyaan singkat, back berisi jawaban jelas.'
      : style === 'campuran' ? 'Campurkan kartu istilah-definisi dan tanya-jawab.'
      : 'Buat kartu istilah-definisi: front berisi istilah/konsep/kata kunci (bukan kalimat panjang), back berisi definisi/penjelasan singkat yang mudah dipahami.'

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat flashcard hanya dari materi. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat flashcard dari materi berikut.

Kembalikan JSON dengan format:
{"cards":[{"front":"...","back":"..."}]}

Aturan:
- Buat tepat ${count} kartu (minimal 4, maksimal 30).
- ${styleGuide}
- Front singkat.
- Back jelas dan ringkas.
- Bahasa Indonesia.
- Hanya berdasarkan materi.

MATERI:
${text}`
      }],
      json: true,
      temperature: 0.4,
    })

    let parsed: any = {}
    try { parsed = extractJson<any>(out) } catch { parsed = {} }
    const cards = (Array.isArray(parsed?.cards) ? parsed.cards : [])
      .filter((c: any) => c && c.front && c.back)
      .slice(0, 30)
      .map((c: any) => ({ front: String(c.front), back: String(c.back) }))
    if (cards.length < 3) return NextResponse.json({ error: 'AI gagal membuat flashcard yang valid. Coba lagi.' }, { status: 500 })

    const { error } = await supabase.from('flashcards').insert({
      material_id: material.id,
      user_id: user.id,
      cards,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ cards, provider })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}
