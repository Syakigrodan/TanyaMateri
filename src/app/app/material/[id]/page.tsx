import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { MaterialWorkspace } from '@/components/MaterialWorkspace'
import { resolveQuestionImageUrls } from '@/lib/materialImages'

export const dynamic = 'force-dynamic'

type Tab = 'ringkasan' | 'kuis' | 'flashcard' | 'tutor'
const TABS: Tab[] = ['ringkasan', 'kuis', 'flashcard', 'tutor']
function asTab(v: unknown): Tab | undefined {
  return typeof v === 'string' && (TABS as string[]).includes(v) ? (v as Tab) : undefined
}

export default async function MaterialPage({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams?: { tab?: string; setup?: string }
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: material, error } = await supabase
    .from('materials')
    .select('id,title,file_name,file_type,extracted_text,created_at')
    .eq('id', params.id)
    .single()

  if (error || !material) notFound()

  const [{ data: summary }, { data: quiz }, { data: flashcards }, { data: messages }, { data: attempts }] =
    await Promise.all([
      supabase
        .from('summaries')
        .select('id,content,created_at')
        .eq('material_id', material.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('quizzes')
        .select('id,questions,created_at')
        .eq('material_id', material.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('flashcards')
        .select('id,cards,created_at')
        .eq('material_id', material.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('chat_messages')
        .select('id,role,content,created_at')
        .eq('material_id', material.id)
        .order('created_at', { ascending: true })
        .limit(50),
      supabase
        .from('quiz_attempts')
        .select('id,score,total,weak_topics,created_at,answers')
        .eq('material_id', material.id)
        .order('created_at', { ascending: false })
        .limit(5),
    ])

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline hover:text-ink"
        >
          <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
          Kembali ke beranda
        </Link>
      </div>
      <MaterialWorkspace
        material={{
          id: material.id,
          title: material.title,
          fileName: material.file_name,
          fileType: material.file_type,
          extractedText: material.extracted_text || '',
          createdAt: material.created_at,
        }}
        initialSummary={summary?.content || null}
        initialQuiz={quiz ? { id: quiz.id, questions: await resolveQuestionImageUrls(supabase, (quiz.questions as any[]) || []) } : null}
        initialFlashcards={(flashcards?.cards as any) || null}
        initialMessages={(messages || []) as any}
        initialAttempts={(attempts || []) as any}
        initialTab={asTab(searchParams?.tab)}
        initialSetup={searchParams?.setup === '1'}
      />
    </div>
  )
}
