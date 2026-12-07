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
    let pointsEarned = 0
    let pointsTotal = 0
    const per: any[] = []
    const weak: string[] = []

    for (let i = 0; i < questions.length; i++) {
      const q: any = questions[i]
      const type = q?.type === 'essay' ? 'essay' : 'mc'
      const pts = Number(q?.points) > 0 ? Number(q.points) : (type === 'essay' ? 20 : 10)
      pointsTotal += pts

      if (type === 'essay') {
        const ans = String(answers?.[i] ?? '').trim()
        let earned = 0
        if (ans.length >= 30) earned = pts
        else if (ans.length >= 10) earned = Math.round(pts * 0.7)
        else if (ans.length > 0) earned = Math.round(pts * 0.4)
        pointsEarned += earned
        const correct = earned >= Math.round(pts * 0.7)
        if (!correct) {
          const t = String(q.topic || q.question || 'Topik').slice(0, 80)
          if (!weak.includes(t)) weak.push(t)
        }
        per.push({
          type: 'essay',
          correct,
          earned,
          points: pts,
          userAnswer: ans,
          sampleAnswer: String(q.sample_answer || ''),
          explanation: String(q.explanation || ''),
          topic: String(q.topic || ''),
        })
      } else {
        const chosen = Number(answers?.[i])
        const correct = chosen === Number(q.answer_index)
        if (correct) pointsEarned += pts
        else {
          const t = String(q.topic || q.question || 'Topik').slice(0, 80)
          if (!weak.includes(t)) weak.push(t)
        }
        per.push({
          type: 'mc',
          correct,
          earned: correct ? pts : 0,
          points: pts,
          explanation: String(q.explanation || ''),
          topic: String(q.topic || ''),
        })
      }
    }

    const payload = {
      quiz_id: quiz.id,
      material_id: material.id,
      user_id: user.id,
      answers,
      score: pointsEarned,
      total: pointsTotal,
      weak_topics: weak,
    }
    const { data: attempt, error: aErr } = await supabase.from('quiz_attempts').insert(payload).select('id,score,total,weak_topics,created_at,answers').single()
    if (aErr) return NextResponse.json({ error: aErr.message }, { status: 500 })

    return NextResponse.json({ result: { score: pointsEarned, total: pointsTotal, per }, attempt })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal menyimpan hasil kuis.' }, { status: 500 })
  }
}
