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
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat kuis.' }, { status: 400 })

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat soal hanya dari materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat kuis pilihan ganda dari materi berikut.

Kembalikan JSON dengan format:
{"questions":[{"question":"...","options":["A","B","C","D"],"answer_index":0,"explanation":"penjelasan singkat kenapa benar","topic":"nama topik"}]}

Aturan:
- Tepat minimal 5 soal, maksimal 8 soal.
- 4 opsi per soal.
- answer_index adalah indeks 0-based dari opsi yang benar.
- Pertanyaan dan penjelasan dalam Bahasa Indonesia.
- Soal harus menguji pemahaman, bukan hal remeh.
- explanation menjelaskan jawaban benar secara singkat.
- topic adalah topik spesifik soal (untuk pelacakan topik lemah).
- Jangan mengarang di luar materi.

MATERI:
${text}`
      }],
      json: true,
      temperature: 0.4,
    })

    let parsed: any = {}
    try { parsed = extractJson<any>(out) } catch { parsed = {} }
    const questions = Array.isArray(parsed?.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : []
    const cleaned = questions
      .filter((q: any) => q && q.question && Array.isArray(q.options) && q.options.length >= 2)
      .slice(0, 10)
      .map((q: any) => ({
        question: String(q.question),
        options: q.options.slice(0, 4).map((o: any) => String(o)),
        answer_index: Math.max(0, Math.min((q.options.length - 1), Number(q.answer_index) || 0)),
        explanation: String(q.explanation || 'Lihat kembali materi terkait topik ini.'),
        topic: String(q.topic || 'Topik terkait'),
      }))

    if (cleaned.length < 3) return NextResponse.json({ error: 'AI gagal membuat kuis yang valid. Coba lagi.' }, { status: 500 })

    const { data, error } = await supabase.from('quizzes').insert({
      material_id: material.id,
      user_id: user.id,
      questions: cleaned,
    }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ quizId: data.id, questions: cleaned, provider })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}
