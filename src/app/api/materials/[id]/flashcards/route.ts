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
    const count = Math.min(200, Math.max(1, Number.isFinite(countRaw) ? Math.round(countRaw) : 10))
    const instruction = String(body?.instruction || '').trim().slice(0, 800)
    const styles = Array.isArray(body?.styles) ? body.styles.map((x:any)=>String(x)) : []

    const text = clampMaterialText(material.extracted_text, 16000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat flashcard.' }, { status: 400 })

    const styleMap: Record<string,string> = {
      istilah: 'istilah-definisi (front istilah/konsep, back definisi singkat)',
      tanya_jawab: 'tanya-jawab (front pertanyaan singkat, back jawaban jelas)',
      konsep_contoh: 'konsep-contoh (front konsep, back contoh/penerapan singkat dari materi)',
      rumus_fakta: 'rumus/fakta kunci (front nama rumus/fakta, back isi rumus/fakta dan kapan dipakai)',
      campuran: 'campuran berbagai jenis kartu',
    }
    const picked = styles.length ? styles.filter((x:string)=>styleMap[x]).map((x:string)=>styleMap[x]) : [styleMap[style] || styleMap.istilah]
    const styleGuide = picked.length > 1 ? `Campurkan jenis kartu berikut secara seimbang: ${picked.join('; ')}.` : `Buat kartu jenis: ${picked[0]}.`
    const instructionLine = instruction ? `\n- Instruksi tambahan dari pengguna (ikuti selama tidak bertentangan dengan materi): ${instruction}` : ''

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat flashcard hanya dari materi. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat flashcard dari materi berikut.

Kembalikan JSON dengan format:
{"cards":[{"front":"...","back":"..."}]}

Aturan:
- Buat tepat ${count} kartu.
- ${styleGuide}
- Front singkat.
- Back jelas dan ringkas.
- Bahasa Indonesia.
- Hanya berdasarkan materi.${instructionLine}
${/\b(gambar|visual|diagram|grafik|bagan|skema|ilustrasi|tabel)\b/i.test(instruction) ? '- Pengguna meminta visual/gambar. Jika relevan, boleh tambahkan field opsional "visual_svg" (SVG sederhana self-contained, tanpa script/external image/link) dan "visual_caption" pada kartu tertentu. Jangan paksa jika tidak akurat. Jangan merujuk "Gambar 1 pada modul".' : ''}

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
      .slice(0, 250)
      .map((c: any) => {
        let visual_svg = typeof c?.visual_svg === 'string' ? c.visual_svg.trim() : ''
        const lower = visual_svg.toLowerCase()
        if (visual_svg && (!lower.includes('<svg') || lower.includes('<script') || lower.includes('foreignobject') || /\son\w+\s*=/.test(lower) || /javascript:/.test(lower))) visual_svg = ''
        if (visual_svg.length > 20000) visual_svg = ''
        const visual_caption = typeof c?.visual_caption === 'string' ? c.visual_caption.trim() : ''
        return { front: String(c.front), back: String(c.back), ...(visual_svg ? { visual_svg, ...(visual_caption ? { visual_caption } : {}) } : {}) }
      })
    if (cards.length < 1) return NextResponse.json({ error: 'AI gagal membuat flashcard yang valid. Coba lagi.' }, { status: 500 })
    let warning: string | null = null
    const wantsVisual = /\b(gambar|visual|diagram|grafik|bagan|skema|ilustrasi|tabel)\b/i.test(instruction)
    if (wantsVisual && !cards.some((c:any)=>c.visual_svg)) warning = 'Kamu meminta visual/gambar, tapi AI tidak bisa membuat visual yang relevan. Flashcard tetap dibuat tanpa visual.'

    const { error } = await supabase.from('flashcards').insert({
      material_id: material.id,
      user_id: user.id,
      cards,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ cards, provider, warning })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const { error } = await supabase.from('flashcards').delete().eq('material_id', material.id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus flashcard.' }, { status: 500 })
  }
}
