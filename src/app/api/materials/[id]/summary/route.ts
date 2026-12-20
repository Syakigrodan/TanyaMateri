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
    const depth = String(body?.depth || 'sedang') // ringkas | sedang | mendalam
    const format = String(body?.format || 'poin') // poin | paragraf_poin | per_bagian | peta_konsep
    const instruction = String(body?.instruction || '').trim().slice(0, 800)
    const wantsVisual = Boolean(body?.wantsVisual) || /\b(gambar|visual|diagram|grafik|bagan|skema|ilustrasi|tabel)\b/i.test(instruction)

    const text = clampMaterialText(material.extracted_text, 24000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk diringkas.' }, { status: 400 })

    const depthGuide: Record<string, string> = {
      ringkas: 'Buat ringkasan ringkas (sekitar 120-220 kata) yang fokus pada inti materi.',
      sedang: 'Buat ringkasan sedang (sekitar 300-600 kata) yang mencakup semua topik penting per bagian/bab.',
      mendalam: 'Buat ringkasan mendalam (sekitar 700-1200 kata) yang mencakup definisi, konsep, contoh, rumus/langkah, dan poin penting per bagian/bab. Jangan melewatkan topik penting.',
    }
    const formatGuide: Record<string, string> = {
      poin: 'Format field ringkasan sebagai poin-poin bernomor/berpoin yang jelas.',
      paragraf_poin: 'Format field ringkasan sebagai paragraf singkat per topik lalu diikuti poin-poin penting.',
      per_bagian: 'Format field ringkasan per bagian/topik dengan heading "## Nama Topik/Bab" lalu poin-poin penting di bawahnya. Ini format paling disarankan.',
      peta_konsep: 'Format field ringkasan sebagai peta konsep teks: "Topik -> subtopik -> penjelasan singkat" yang terstruktur.',
    }
    const poinCount = depth === 'mendalam' ? 10 : depth === 'ringkas' ? 4 : 6

    // Untuk materi panjang, lakukan ringkasan bertahap (chunking) agar tidak terpotong/terlalu umum.
    const chunkSize = 12000
    const overlap = 500
    const chunks: string[] = []
    for (let i = 0; i < text.length; i += (chunkSize - overlap)) {
      const part = text.slice(i, i + chunkSize).trim()
      if (part.length > 50) chunks.push(part)
      if (chunks.length >= 8) break // batasi aman
    }

    const instructionLine = instruction ? `\n- Instruksi tambahan dari pengguna (ikuti selama tidak bertentangan dengan materi): ${instruction}` : ''
    let sourceForFinal = text

    if (chunks.length > 1) {
      const partials: string[] = []
      for (let idx = 0; idx < chunks.length; idx++) {
        const { text: partial } = await generate({
          system: 'Kamu adalah asisten belajar. Ringkas HANYA dari materi yang diberikan. Jangan mengarang. Keluarkan teks terstruktur saja.',
          messages: [{
            role: 'user',
            content: `Ini BAGIAN ${idx + 1} dari ${chunks.length} materi. Buat catatan ringkas tapi lengkap untuk bagian ini agar nanti bisa digabung jadi ringkasan utuh.

Aturan:
- Bahasa Indonesia jelas.
- Tangkap topik, definisi, konsep, contoh, rumus/istilah penting.
- Gunakan heading "## ..." bila ada topik/bab terdeteksi.
- Jangan mengarang di luar materi.${instructionLine}

MATERI (BAGIAN ${idx + 1}/${chunks.length}):
${chunks[idx]}`
          }],
          temperature: 0.2,
        })
        if (partial && partial.trim()) partials.push(`## Bagian ${idx + 1}\n${partial.trim()}`)
      }
      if (partials.length > 0) {
        sourceForFinal = partials.join('\n\n').slice(0, 24000)
      }
    }

    const { text: out, provider: p2 } = await generate({
      system: 'Kamu adalah asisten belajar. Jawab hanya berdasarkan materi. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat ringkasan dari materi berikut.

Kembalikan JSON dengan format:
{"ringkasan":"...", "poin_utama":["..."], "topik":["..."]}

Aturan:
- Bahasa Indonesia jelas dan mudah dipahami mahasiswa/siswa.
- ${depthGuide[depth] || depthGuide.sedang}
- ${formatGuide[format] || formatGuide.per_bagian}
- poin_utama berisi ${poinCount} poin penting (spesifik, bukan umum).
- topik berisi 3-12 nama topik/bab utama.
- Jangan mengarang di luar materi.${instructionLine}
${wantsVisual ? '- Pengguna meminta visual/gambar. Jika relevan, sertakan field "visual_svg" berisi SVG sederhana self-contained (tanpa script, tanpa external image/link), dan "visual_caption" singkat. Visual harus membantu memahami materi (diagram alur/bagan/tabel/grafik sederhana). Jika tidak memungkinkan membuat visual yang akurat dari materi, jangan paksa (biarkan kosong). Jangan merujuk \"Gambar 1 pada modul\".' : '- Jangan menyertakan visual_svg kecuali benar-benar diminta.'}

${chunks.length > 1 ? 'CATATAN BAGIAN-DEMI-BAGIAN (sudah diekstrak dari seluruh materi, gunakan ini sebagai sumber utama):' : 'MATERI:'}
${sourceForFinal}`
      }],
      json: true,
      temperature: 0.3,
    })

    let content: any = {}
    try { content = extractJson<any>(out) } catch { content = { ringkasan: out, poin_utama: [] } }
    let visual_svg = typeof content?.visual_svg === 'string' ? content.visual_svg.trim() : ''
    const lower = visual_svg.toLowerCase()
    if (visual_svg && (!lower.includes('<svg') || lower.includes('<script') || lower.includes('foreignobject') || /\son\w+\s*=/.test(lower) || /javascript:/.test(lower))) visual_svg = ''
    if (visual_svg.length > 30000) visual_svg = ''
    const visual_caption = typeof content?.visual_caption === 'string' ? content.visual_caption.trim() : ''
    content = {
      ringkasan: String(content?.ringkasan || out).trim(),
      poin_utama: Array.isArray(content?.poin_utama) ? content.poin_utama.map((s: any) => String(s)) : [],
      topik: Array.isArray(content?.topik) ? content.topik.map((s: any) => String(s)) : [],
      ...(visual_svg ? { visual_svg, ...(visual_caption ? { visual_caption } : {}) } : {}),
    }
    if (!content.ringkasan) return NextResponse.json({ error: 'AI gagal membuat ringkasan. Coba lagi.' }, { status: 500 })
    let warning: string | null = null
    if (wantsVisual && !visual_svg) warning = 'Kamu meminta visual/gambar, tapi AI tidak bisa membuat visual yang relevan dari materi ini. Ringkasan tetap dibuat tanpa visual.'

    const { error } = await supabase.from('summaries').insert({
      material_id: material.id,
      user_id: user.id,
      content,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ summary: content, provider: p2, warning })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const { error } = await supabase.from('summaries').delete().eq('material_id', material.id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menghapus ringkasan.' }, { status: 500 })
  }
}
