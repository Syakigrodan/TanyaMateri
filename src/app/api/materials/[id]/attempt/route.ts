import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial } from '@/lib/material'
import { gradeAnswer, normalizeQuestion } from '@/lib/quiz'
import type { QuizType } from '@/lib/quiz'

export const runtime = 'nodejs'

function resolveQuestionType(rawType: unknown): QuizType {
  if (rawType === 'mc' || rawType === 'essay' || rawType === 'true_false' || rawType === 'short_answer') {
    return rawType
  }
  return 'mc'
}

function displayTrueFalseAnswer(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase()
    if (v === 'true') return true
    if (v === 'false') return false
  }
  return null
}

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
      const nq = normalizeQuestion(q, resolveQuestionType(q?.type))
      if (!nq) {
        per.push({
          type: 'mc',
          correct: false,
          earned: 0,
          points: 0,
          explanation: 'Soal tidak valid.',
          topic: 'Soal tidak valid',
          answer_index: 0,
          options: [],
          userAnswer: answers?.[i] ?? null,
        })
        continue
      }

      const graded = gradeAnswer(nq, answers?.[i])
      pointsTotal += nq.points
      pointsEarned += graded.earned

      if (!graded.correct) {
        const t = String(nq.topic || nq.question || 'Topik').slice(0, 80)
        if (!weak.includes(t)) weak.push(t)
      }

      const item: any = {
        type: nq.type,
        correct: graded.correct,
        earned: graded.earned,
        points: nq.points,
        explanation: nq.explanation,
        topic: nq.topic,
      }

      if (nq.type === 'mc') {
        item.answer_index = nq.answer_index
        item.options = nq.options
      } else if (nq.type === 'true_false') {
        item.answer = nq.answer
        item.userAnswer = displayTrueFalseAnswer(answers?.[i])
      } else {
        item.userAnswer = String(answers?.[i] ?? '').trim()
        item.sampleAnswer = nq.sample_answer || ''
        item.keywords = nq.keywords || []
      }

      per.push(item)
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
