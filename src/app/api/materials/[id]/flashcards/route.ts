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
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat flashcard.' }, { status: 400 })

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat flashcard hanya dari materi. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat flashcard dari materi berikut.

Kembalikan JSON dengan format:
{"cards":[{"front":"istilah/pertanyaan singkat","back":"definisi/penjelasan singkat"}]}

Aturan:
- 6 sampai 12 kartu.
- Front singkat (istilah, konsep, atau pertanyaan).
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
      .slice(0, 20)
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
