import { NextRequest, NextResponse } from 'next/server'
import { getOwnedMaterial } from '@/lib/material'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getOwnedMaterial(params.id)
    if ('error' in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status })
    const { supabase, user, material } = ctx
    const body = await req.json().catch(() => ({}))

    const clear = {
      summary: !!body?.summary,
      flashcards: !!body?.flashcards,
      quiz: !!body?.quiz,
      chat: !!body?.chat,
      attempts: !!body?.attempts,
    }
    if (!Object.values(clear).some(Boolean)) {
      return NextResponse.json({ error: 'Pilih minimal satu yang ingin direset.' }, { status: 400 })
    }

    const tasks: PromiseLike<any>[] = []
    if (clear.summary) tasks.push(supabase.from('summaries').delete().eq('material_id', material.id).eq('user_id', user.id))
    if (clear.flashcards) tasks.push(supabase.from('flashcards').delete().eq('material_id', material.id).eq('user_id', user.id))
    if (clear.quiz) tasks.push(supabase.from('quizzes').delete().eq('material_id', material.id).eq('user_id', user.id))
    if (clear.chat) tasks.push(supabase.from('chat_messages').delete().eq('material_id', material.id).eq('user_id', user.id))
    if (clear.attempts) tasks.push(supabase.from('quiz_attempts').delete().eq('material_id', material.id).eq('user_id', user.id))

    const results = await Promise.all(tasks)
    const err = results.find((r: any) => r?.error)?.error
    if (err) return NextResponse.json({ error: err.message || 'Gagal mereset data.' }, { status: 500 })

    return NextResponse.json({ ok: true, cleared: clear })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Gagal mereset data.' }, { status: 500 })
  }
}
