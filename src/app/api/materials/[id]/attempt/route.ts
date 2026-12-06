import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial } from '@/lib/material'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))
    const quizId = String(body?.quizId || '')
    const answers = body?.answers || {}

    const { data: quiz, error: qErr } = await supabase
      .from('quizzes')
      .select('id,questions')
      .eq('id', quizId)
      .eq('material_id', material.id)
      .single()
    if (qErr || !quiz) return NextResponse.json({ error: 'Kuis tidak ditemukan.' }, { status: 404 })

    const questions = Array.isArray(quiz.questions) ? quiz.questions : []
    let score = 0
    const per: any[] = []
    const weak: string[] = []
    for (let i = 0; i < questions.length; i++) {
      const q: any = questions[i]
      const chosen = Number(answers?.[i])
      const correct = chosen === Number(q.answer_index)
      if (correct) score++
      else {
        const t = String(q.topic || q.question || 'Topik').slice(0, 80)
        if (!weak.includes(t)) weak.push(t)
      }
      per.push({ correct, explanation: String(q.explanation || ''), topic: String(q.topic || '') })
    }

    const payload = {
      quiz_id: quiz.id,
      material_id: material.id,
      user_id: user.id,
      answers,
      score,
      total: questions.length,
      weak_topics: weak,
    }
    const { data: attempt, error: aErr } = await supabase.from('quiz_attempts').insert(payload).select('id,score,total,weak_topics,created_at,answers').single()
    if (aErr) return NextResponse.json({ error: aErr.message }, { status: 500 })

    return NextResponse.json({ result: { score, total: questions.length, per }, attempt })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menyimpan hasil kuis.' }, { status: 500 })
  }
}
