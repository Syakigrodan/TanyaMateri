import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial, clampMaterialText } from '@/lib/material'
import { generate } from '@/lib/ai/provider'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { material } = ctx
    const body = await req.json().catch(() => ({}))
    const question = String(body?.question || '')
    const correctAnswer = String(body?.correctAnswer || '')
    const userAnswer = String(body?.userAnswer || '')
    const topic = String(body?.topic || '')

    const text = clampMaterialText(material.extracted_text, 8000)
    const { text: out, provider } = await generate({
      system: 'Kamu tutor yang sabar. Jelaskan ulang dengan sangat sederhana berdasarkan materi. Bahasa Indonesia. Jangan mengarang di luar materi.',
      messages: [{
        role: 'user',
        content: `Siswa salah menjawab soal berikut. Jelaskan ulang dengan bahasa lebih sederhana, langkah demi langkah singkat, dan beri 1 contoh sederhana yang sesuai konteks materi.

Topik: ${topic}
Pertanyaan: ${question}
Jawaban siswa: ${userAnswer}
Jawaban benar: ${correctAnswer}

MATERI ACUAN:
${text}

Balas langsung teks penjelasan (bukan JSON), maksimal 120 kata.`
      }],
      temperature: 0.4,
    })

    return NextResponse.json({ explanation: out.trim(), provider })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal membuat penjelasan ulang.' }, { status: 500 })
  }
}
