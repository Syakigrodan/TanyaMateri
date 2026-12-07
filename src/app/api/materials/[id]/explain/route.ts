import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate, friendlyAiError } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { material } = ctx
    const body = await req.json().catch(() => ({}))
    const question = String(body?.question || '').trim()
    const correctAnswer = String(body?.correctAnswer || '').trim()
    const userAnswer = String(body?.userAnswer || '').trim()
    const topic = String(body?.topic || '').trim()
    if (!question) return NextResponse.json({ error: 'Pertanyaan tidak valid.' }, { status: 400 })

    const text = clampMaterialText(material.extracted_text, 8000)
    const { text: out, provider } = await generate({
      system: 'Kamu tutor yang sabar. Jelaskan ulang dengan sangat sederhana berdasarkan materi. Bahasa Indonesia. Jangan mengarang di luar materi.',
      messages: [{
        role: 'user',
        content: `Siswa salah menjawab soal berikut. Jelaskan ulang dengan bahasa lebih sederhana, langkah demi langkah singkat, dan beri 1 contoh sederhana yang sesuai konteks materi.

Topik: ${topic || '-'}
Pertanyaan: ${question}
Jawaban siswa: ${userAnswer || '-'}
Jawaban benar: ${correctAnswer || '-'}

MATERI ACUAN:
${text}

Balas langsung teks penjelasan (bukan JSON), maksimal 120 kata.`
      }],
      temperature: 0.4,
    })

    const explanation = (out || '').trim()
    if (!explanation) return NextResponse.json({ error: 'AI tidak menghasilkan penjelasan. Coba lagi.' }, { status: 500 })
    return NextResponse.json({ explanation, provider })
  } catch (e: any) {
    return NextResponse.json({ error: friendlyAiError(e) }, { status: 500 })
  }
}
