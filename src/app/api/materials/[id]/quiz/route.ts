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

    const countRaw = Number(body?.count || 5)
    const count = Math.min(30, Math.max(3, Number.isFinite(countRaw) ? Math.round(countRaw) : 5))
    const typePref = String(body?.type || 'campuran') // campuran | mc | essay

    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat kuis.' }, { status: 400 })

    const typeGuide =
      typePref === 'mc' ? `Buat SEMUA soal pilihan ganda (type "mc").`
      : typePref === 'essay' ? `Buat SEMUA soal esai (type "essay").`
      : `Buat campuran: sekitar ${Math.max(2, count - Math.max(1, Math.round(count * 0.3)))} pilihan ganda (type "mc") dan sisanya esai (type "essay"). Minimal 1 esai jika jumlah soal >= 4.`

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat soal hanya dari materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat kuis dari materi berikut.

Kembalikan JSON dengan format:
{"questions":[
  {"type":"mc","question":"...","options":["A","B","C","D"],"answer_index":0,"explanation":"penjelasan singkat","topic":"topik","points":10},
  {"type":"essay","question":"...","sample_answer":"jawaban contoh singkat yang benar berdasarkan materi","explanation":"panduan penilaian singkat","topic":"topik","points":20}
]}

Aturan:
- Buat tepat ${count} soal.
- ${typeGuide}
- Soal pilihan ganda: 4 opsi, answer_index 0-based.
- Soal esai: minta jawaban singkat/pemahaman, sertakan sample_answer dan explanation sebagai rubrik.
- Pertanyaan, opsi, dan penjelasan dalam Bahasa Indonesia.
- Soal harus menguji pemahaman.
- topic adalah topik spesifik soal.
- points: MC = 10, Essay = 20.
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
      .filter((q: any) => q && q.question)
      .slice(0, 30)
      .map((q: any) => {
        const type = (typePref === 'mc') ? 'mc' : (typePref === 'essay') ? 'essay' : (q?.type === 'essay' ? 'essay' : 'mc')
        if (type === 'essay') {
          return {
            type: 'essay',
            question: String(q.question),
            sample_answer: String(q.sample_answer || q.answer || ''),
            explanation: String(q.explanation || 'Jawab sesuai poin penting dari materi.'),
            topic: String(q.topic || 'Topik terkait'),
            points: Number(q.points) > 0 ? Number(q.points) : 20,
          }
        }
        const options = Array.isArray(q.options) ? q.options.slice(0, 4).map((o: any) => String(o)) : []
        return {
          type: 'mc',
          question: String(q.question),
          options: options.length >= 2 ? options : ['A', 'B', 'C', 'D'],
          answer_index: Math.max(0, Math.min((options.length || 4) - 1, Number(q.answer_index) || 0)),
          explanation: String(q.explanation || 'Lihat kembali materi terkait topik ini.'),
          topic: String(q.topic || 'Topik terkait'),
          points: Number(q.points) > 0 ? Number(q.points) : 10,
        }
      })
      .filter((q: any) => q.type === 'essay' || (Array.isArray(q.options) && q.options.length >= 2))

    if (cleaned.length < 1) return NextResponse.json({ error: 'AI gagal membuat kuis yang valid. Coba lagi.' }, { status: 500 })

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
