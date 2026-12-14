import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, extractJson, friendlyAiError } from '@/lib/ai/provider'
import { normalizeQuestion, type QuizQuestion } from '@/lib/quiz'

export const runtime = 'nodejs'

const ALLOWED_TYPES = ['campuran', 'mc', 'essay', 'true_false', 'short_answer'] as const
type TypePref = (typeof ALLOWED_TYPES)[number]

function resolveTypePref(raw: unknown): TypePref {
  const v = String(raw || 'campuran')
  return (ALLOWED_TYPES as readonly string[]).includes(v) ? (v as TypePref) : 'campuran'
}

function buildTypeGuide(typePref: TypePref, count: number): string {
  switch (typePref) {
    case 'mc':
      return 'Buat SEMUA soal pilihan ganda (type "mc").'
    case 'essay':
      return 'Buat SEMUA soal esai (type "essay").'
    case 'true_false':
      return 'Buat SEMUA soal benar/salah (type "true_false") dengan field "answer" boolean (true/false).'
    case 'short_answer':
      return 'Buat SEMUA soal isian singkat (type "short_answer") dengan "sample_answer" dan "keywords" (array kata kunci).'
    case 'campuran':
    default:
      if (count >= 5) {
        return 'Buat campuran tipe soal: mc, true_false, short_answer, dan sertakan minimal 1 soal essay. Sebarkan tipe secara seimbang.'
      }
      return 'Buat campuran tipe soal: mc, true_false, dan short_answer. Sebarkan tipe secara seimbang.'
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))

    const countRaw = Number(body?.count || 5)
    const count = Math.min(30, Math.max(3, Number.isFinite(countRaw) ? Math.round(countRaw) : 5))
    const typePref = resolveTypePref(body?.type)

    const text = clampMaterialText(material.extracted_text, 12000)
    if (text.length < 30) return NextResponse.json({ error: 'Teks materi terlalu pendek untuk dibuat kuis.' }, { status: 400 })

    const typeGuide = buildTypeGuide(typePref, count)

    const { text: out, provider } = await generate({
      system: 'Kamu adalah asisten belajar. Buat soal hanya dari materi yang diberikan. Keluarkan JSON valid saja.',
      messages: [{
        role: 'user',
        content: `Buat kuis dari materi berikut.

Kembalikan JSON dengan format:
{"questions":[
  {"type":"mc","question":"...","options":["A","B","C","D"],"answer_index":0,"explanation":"penjelasan singkat","topic":"topik","points":10},
  {"type":"essay","question":"...","sample_answer":"jawaban contoh singkat yang benar berdasarkan materi","explanation":"panduan penilaian singkat","topic":"topik","points":20},
  {"type":"true_false","question":"...","answer":true,"explanation":"penjelasan singkat","topic":"topik","points":10},
  {"type":"short_answer","question":"...","sample_answer":"jawaban singkat yang benar","keywords":["kata","kunci"],"explanation":"penjelasan singkat","topic":"topik","points":10}
]}

Aturan:
- Buat tepat ${count} soal.
- ${typeGuide}
- Soal pilihan ganda (mc): 4 opsi, answer_index 0-based.
- Soal esai (essay): minta jawaban singkat/pemahaman, sertakan sample_answer dan explanation sebagai rubrik.
- Soal benar/salah (true_false): sertakan field "answer" boolean (true atau false).
- Soal isian singkat (short_answer): sertakan "sample_answer" dan "keywords" (array kata kunci penting).
- Pertanyaan, opsi, dan penjelasan dalam Bahasa Indonesia.
- Soal harus menguji pemahaman dan hanya berdasarkan materi.
- Setiap soal wajib punya "topic" (topik spesifik) dan "points" (angka).
- points: MC/true_false/short_answer = 10, Essay = 20.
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
    const cleaned: QuizQuestion[] = questions
      .slice(0, 30)
      .map((q: any) => normalizeQuestion(q, typePref))
      .filter((q: QuizQuestion | null): q is QuizQuestion => q !== null && (typePref === 'campuran' || q.type === typePref))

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
