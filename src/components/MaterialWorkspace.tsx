'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Copy,
  Trash2,
  PenLine,
  CheckCircle2,
  AlertCircle,
  Send,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  FileText,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Progress,
  Tabs,
  useToast,
} from '@/components/ui'

type Material = {
  id: string
  title: string
  fileName: string | null
  fileType: string | null
  extractedText: string
  createdAt: string
}
type Summary = { poin_utama: string[]; ringkasan: string; topik?: string[] } | null
type QuizQ = {
  type?: 'mc' | 'essay' | 'true_false' | 'short_answer'
  question: string
  options?: string[]
  answer_index?: number
  answer?: boolean
  explanation: string
  topic?: string
  points?: number
  sample_answer?: string
  keywords?: string[]
}
type Quiz = { id: string; questions: QuizQ[] } | null
type Flashcard = { front: string; back: string }
type Msg = { id?: string; role: 'user' | 'assistant'; content: string }
type Attempt = {
  id: string
  score: number
  total: number
  weak_topics: any
  created_at: string
  answers: any
}

const TABS = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'kuis', label: 'Kuis' },
  { id: 'flashcard', label: 'Flashcard' },
  { id: 'tutor', label: 'Tanya Tutor' },
] as const
type TabKey = (typeof TABS)[number]['id']

function fmtDate(s: string) {
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(d)
  } catch {
    return ''
  }
}

function pointsOf(q: QuizQ) {
  return Number(q.points) > 0 ? Number(q.points) : q.type === 'essay' ? 20 : 10
}

function normalizeAnswerText(s: string) {
  return (s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u00C0-\u024F\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Local approximation of the server short_answer rule so feedback is instant in mode "langsung".
// The authoritative score still comes from the submit API (result.per overrides gradedMap).
function localCheckShortAnswer(answer: string, sampleAnswer: string, keywords?: string[]) {
  const answerNorm = normalizeAnswerText(answer)
  if (!answerNorm) return false
  const sampleNorm = normalizeAnswerText(sampleAnswer || '')
  if (sampleNorm && answerNorm.includes(sampleNorm)) return true
  const tokens = (keywords && keywords.length ? keywords : (sampleAnswer || '').split(/\s+/))
    .map(normalizeAnswerText)
    .flatMap((k) => k.split(' '))
    .filter((k) => k.length > 2)
  const answerTokens = answerNorm.split(' ').filter(Boolean)
  const hits = tokens.filter((k) => answerTokens.includes(k)).length
  const keywordRatio = tokens.length ? hits / tokens.length : 0
  const sampleTokens = sampleNorm.split(' ').filter((t) => t.length > 2)
  const sharedMeaningful = sampleTokens.filter((t) => answerTokens.includes(t)).length
  return keywordRatio >= 0.3 || sharedMeaningful >= 3
}

export function MaterialWorkspace({
  material,
  initialSummary,
  initialQuiz,
  initialFlashcards,
  initialMessages,
  initialAttempts,
  initialTab,
}: {
  material: Material
  initialSummary: Summary
  initialQuiz: Quiz
  initialFlashcards: Flashcard[] | null
  initialMessages: Msg[]
  initialAttempts: Attempt[]
  initialTab?: TabKey
}) {
  const router = useRouter()
  const toast = useToast()
  const [tab, setTab] = useState<TabKey>(initialTab || 'ringkasan')
  const [summary, setSummary] = useState<Summary>(initialSummary)
  const [quiz, setQuiz] = useState<Quiz>(initialQuiz)
  const [cards, setCards] = useState<Flashcard[] | null>(initialFlashcards)
  const [messages, setMessages] = useState<Msg[]>(initialMessages || [])
  const [attempts, setAttempts] = useState<Attempt[]>(initialAttempts || [])

  const [loading, setLoading] = useState<string | null>(null)
  const [err, setErr] = useState<string>('')
  const [notice, setNotice] = useState<string>('')
  const [deleting, setDeleting] = useState(false)

  // settings
  const [summaryDepth, setSummaryDepth] = useState<'singkat' | 'sedang' | 'lengkap'>('sedang')
  const [summaryFormat, setSummaryFormat] = useState<'paragraf_poin' | 'poin' | 'peta_konsep'>(
    'paragraf_poin',
  )
  const [quizCount, setQuizCount] = useState<number>(5)
  const [quizType, setQuizType] = useState<
    'campuran' | 'mc' | 'essay' | 'true_false' | 'short_answer'
  >('campuran')
  const [quizMode, setQuizMode] = useState<'langsung' | 'akhir'>('langsung')
  const [cardCount, setCardCount] = useState<number>(10)
  const [cardStyle, setCardStyle] = useState<'istilah' | 'tanya_jawab' | 'campuran'>('istilah')

  // quiz state
  const [answers, setAnswers] = useState<Record<number, number | string | boolean>>({})
  const [result, setResult] = useState<{ score: number; total: number; per: any[] } | null>(null)
  const [gradedMap, setGradedMap] = useState<Record<number, any>>({})
  const [simpleExp, setSimpleExp] = useState<Record<number, string>>({})
  const [simpleLoading, setSimpleLoading] = useState<number | null>(null)

  // flashcard state
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // chat
  const [draft, setDraft] = useState('')
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  const canUseText = material.extractedText.trim().length >= 30
  const textLength = material.extractedText.trim().length
  const materialDate = fmtDate(material.createdAt)

  async function postJson(url: string, body?: any) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data?.error || 'Terjadi kesalahan.')
    return data
  }

  async function copySummary() {
    if (!summary) return
    const parts = [
      material.title,
      '',
      summary.ringkasan,
      summary.poin_utama?.length
        ? `\nPoin utama:\n${summary.poin_utama.map((p) => `- ${p}`).join('\n')}`
        : '',
    ].filter(Boolean)
    try {
      await navigator.clipboard.writeText(parts.join('\n'))
      toast.show('Ringkasan disalin ke clipboard.', 'success')
    } catch {
      toast.show('Gagal menyalin ringkasan.', 'danger')
    }
  }

  async function genSummary() {
    setErr('')
    setNotice('')
    setLoading('summary')
    try {
      const data = await postJson(`/api/materials/${material.id}/summary`, {
        depth: summaryDepth,
        format: summaryFormat,
      })
      setSummary(data.summary)
      const msg = 'Ringkasan berhasil dibuat.'
      setNotice(msg)
      toast.show(msg, 'success')
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
    } finally {
      setLoading(null)
    }
  }

  async function genQuiz() {
    setErr('')
    setNotice('')
    setLoading('quiz')
    try {
      const data = await postJson(`/api/materials/${material.id}/quiz`, {
        count: quizCount,
        type: quizType,
      })
      setQuiz({ id: data.quizId, questions: data.questions })
      setAnswers({})
      setResult(null)
      setSimpleExp({})
      setGradedMap({})
      const msg = 'Kuis berhasil dibuat.'
      setNotice(msg)
      toast.show(msg, 'success')
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
    } finally {
      setLoading(null)
    }
  }

  async function genCards() {
    setErr('')
    setNotice('')
    setLoading('flashcards')
    try {
      const data = await postJson(`/api/materials/${material.id}/flashcards`, {
        style: cardStyle,
        count: cardCount,
      })
      setCards(data.cards)
      setCardIdx(0)
      setFlipped(false)
      const msg = 'Flashcard berhasil dibuat.'
      setNotice(msg)
      toast.show(msg, 'success')
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
    } finally {
      setLoading(null)
    }
  }

  async function submitQuiz() {
    if (!quiz) return
    // Note: boolean `false` is a valid true/false answer, so only undefined/empty string count as unanswered.
    const unanswered = quiz.questions.findIndex(
      (_, i) => answers[i] === undefined || answers[i] === '',
    )
    if (unanswered !== -1) {
      setErr(`Jawab dulu soal nomor ${unanswered + 1}.`)
      return
    }
    setErr('')
    setLoading('attempt')
    try {
      const data = await postJson(`/api/materials/${material.id}/attempt`, {
        quizId: quiz.id,
        answers,
      })
      setResult(data.result)
      const gm: Record<number, any> = {}
      ;(data.result?.per || []).forEach((pRes: any, i: number) => {
        gm[i] = pRes
      })
      setGradedMap(gm)
      setAttempts((prev) => [data.attempt, ...prev].slice(0, 5))
      setNotice('Kuis dinilai. Lihat penjelasan di bawah.')
      toast.show('Nilai kuis disimpan ke progres.', 'success')
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
    } finally {
      setLoading(null)
    }
  }

  async function explainSimpler(i: number) {
    if (!quiz) return
    const q = quiz.questions[i]
    setSimpleLoading(i)
    try {
      const qt =
        q.type === 'essay' || q.type === 'true_false' || q.type === 'short_answer' ? q.type : 'mc'
      let userAnswer = ''
      let correctAnswer = ''
      let options: string[] = q.options || []
      if (qt === 'mc') {
        userAnswer = String(q.options?.[Number(answers[i])] ?? '')
        correctAnswer = String(q.options?.[Number(q.answer_index)] ?? '')
      } else if (qt === 'true_false') {
        const ua = answers[i]
        userAnswer = typeof ua === 'boolean' ? (ua ? 'Benar' : 'Salah') : ''
        correctAnswer = q.answer ? 'Benar' : 'Salah'
        options = ['Benar', 'Salah']
      } else {
        userAnswer = String(answers[i] ?? '')
        correctAnswer = String(q.sample_answer || q.explanation || '')
      }
      const data = await postJson(`/api/materials/${material.id}/explain`, {
        question: q.question,
        options,
        userAnswer,
        correctAnswer,
        topic: q.topic || q.question,
      })
      setSimpleExp((prev) => ({ ...prev, [i]: data.explanation }))
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setSimpleLoading(null)
    }
  }

  async function sendChat() {
    const msg = draft.trim()
    if (!msg || loading === 'chat') return
    setErr('')
    setDraft('')
    const nextMsgs = [...messages, { role: 'user' as const, content: msg }]
    setMessages(nextMsgs)
    setLoading('chat')
    try {
      const data = await postJson(`/api/materials/${material.id}/chat`, { message: msg })
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }])
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      setTimeout(
        () => chatEndRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }),
        50,
      )
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(null)
    }
  }

  async function deleteMaterial() {
    if (
      !confirm(
        `Hapus materi "${material.title}"? Ringkasan, kuis, flashcard, chat, dan progres terkait juga akan dihapus.`,
      )
    )
      return
    setErr('')
    setNotice('')
    setDeleting(true)
    try {
      const res = await fetch(`/api/materials/${material.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Gagal menghapus materi.')
      toast.show('Materi dihapus.', 'neutral')
      router.push('/app/library')
      router.refresh()
    } catch (e: any) {
      setErr(e.message || 'Gagal menghapus materi.')
      setDeleting(false)
    }
  }

  const weakTopics = useMemo(() => {
    const topics: string[] = []
    for (const a of attempts) {
      const wt = Array.isArray(a.weak_topics) ? a.weak_topics : []
      for (const t of wt) if (t && !topics.includes(t)) topics.push(String(t))
    }
    return topics.slice(0, 8)
  }, [attempts])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Ruang belajar materi
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {material.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink/85">
                <FileText size={14} strokeWidth={1.8} className="text-accent" aria-hidden="true" />
                {material.fileName || 'Catatan teks'}
              </span>
              <span className="hidden text-border sm:inline" aria-hidden="true">•</span>
              <span>{(material.fileType || 'MATERI').toUpperCase()}</span>
              {materialDate && (
                <>
                  <span className="hidden text-border sm:inline" aria-hidden="true">•</span>
                  <span>Ditambahkan {materialDate}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {summary && (
              <Button type="button" variant="secondary" size="sm" onClick={copySummary}>
                <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
                Salin ringkasan
              </Button>
            )}
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={deleteMaterial}
              loading={deleting}
              disabled={loading !== null}
            >
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              {deleting ? 'Menghapus...' : 'Hapus materi'}
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-border bg-surface-alt/35 px-3.5 py-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              canUseText
                ? 'bg-[var(--success)]/10 text-[var(--success)]'
                : 'bg-[var(--warn)]/10 text-[var(--warn)]'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${canUseText ? 'bg-[var(--success)]' : 'bg-[var(--warn)]'}`} aria-hidden="true" />
            {canUseText ? 'Siap dipelajari' : 'Teks belum cukup'}
          </span>
          <p className="text-xs text-muted">
            {canUseText
              ? `${textLength.toLocaleString('id-ID')} karakter teks berhasil dibaca. Pilih alat belajar di bawah.`
              : 'Minimal 30 karakter teks dibutuhkan agar ringkasan, kuis, dan flashcard bisa dibuat.'}
          </p>
        </div>
      </div>

      {!canUseText && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--warn)]/40 bg-surface px-4 py-3 text-sm text-[var(--warn)]"
        >
          <AlertTriangle size={17} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <strong>Teks materi terlalu pendek.</strong> Ringkasan, kuis, dan flashcard butuh teks
            minimal 30 karakter. Coba unggah ulang file yang berisi teks, atau tempel catatanmu saat
            mengunggah materi baru.
          </div>
        </div>
      )}

      {err && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--danger)]/40 bg-surface-alt px-4 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle size={17} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--success)]/40 bg-surface-alt px-4 py-3 text-sm text-[var(--success)]"
        >
          <CheckCircle2 size={17} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        items={TABS.map((t) => ({ id: t.id, label: t.label }))}
        value={tab}
        onChange={(id) => {
          setTab(id as TabKey)
          setErr('')
          setNotice('')
        }}
        aria-label="Langkah belajar"
      />

      {/* RINGKASAN */}
      {tab === 'ringkasan' && (
        <Card className="tm-tab-panel">
          <CardBody className="space-y-5 p-6">
            <div className="flex flex-col gap-4 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-ink">Ringkasan Materi</h2>
                  {summary && <Badge tone="neutral">Tersedia</Badge>}
                </div>
                <p className="max-w-2xl text-sm text-muted">
                  Ringkas isi materi menjadi poin-poin penting yang mudah dipelajari ulang.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {summary && (
                  <Button type="button" variant="secondary" size="sm" onClick={copySummary}>
                    <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
                    Salin
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={genSummary}
                  loading={loading === 'summary'}
                  disabled={loading !== null || !canUseText}
                >
                  <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                  {loading === 'summary'
                    ? 'Menyusun ringkasan...'
                    : summary
                      ? 'Buat ulang'
                      : 'Buat ringkasan'}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Tingkat detail</span>
                <select
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  value={summaryDepth}
                  onChange={(e) => setSummaryDepth(e.target.value as any)}
                >
                  <option value="singkat">Singkat</option>
                  <option value="sedang">Sedang</option>
                  <option value="lengkap">Lengkap</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Format</span>
                <select
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  value={summaryFormat}
                  onChange={(e) => setSummaryFormat(e.target.value as any)}
                >
                  <option value="paragraf_poin">Paragraf + poin</option>
                  <option value="poin">Poin utama</option>
                  <option value="peta_konsep">Peta konsep (teks)</option>
                </select>
              </label>
            </div>

            {loading === 'summary' && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label="Sedang menyusun ringkasan materi..." />
                <p className="mt-2 text-xs text-muted">Biasanya butuh beberapa detik, tergantung panjang materi.</p>
              </div>
            )}

            {!summary && loading !== 'summary' && (
              <EmptyState
                title="Belum ada ringkasan"
                description="Atur tingkat detail dan format di atas, lalu buat ringkasan untuk melihat inti materi."
                action={
                  <Button
                    type="button"
                    onClick={genSummary}
                    disabled={loading !== null || !canUseText}
                  >
                    Buat ringkasan
                  </Button>
                }
              />
            )}

            {summary && (
              <div className="space-y-5">
                <div className="rounded-lg border border-border bg-bg p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Ringkasan Materi
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink sm:text-base">
                    {summary.ringkasan}
                  </p>
                </div>

                {summary.poin_utama?.length > 0 && (
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Poin utama</h3>
                    <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted sm:text-base">
                      {summary.poin_utama.map((p, i) => (
                        <li key={i} className="text-ink/90">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {summary.topik && summary.topik.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    {summary.topik.map((t, i) => (
                      <Badge key={i} tone="neutral">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* KUIS */}
      {tab === 'kuis' && (
        <Card className="tm-tab-panel">
          <CardBody className="space-y-5 p-6">
            <div className="flex flex-col gap-4 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-ink">Kuis Pemahaman</h2>
                  {quiz && <Badge tone="neutral">{quiz.questions.length} soal</Badge>}
                </div>
                <p className="max-w-2xl text-sm text-muted">
                  Uji pemahamanmu dengan soal dari materi ini. Atur jumlah, tipe, dan mode jawabannya.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={genQuiz}
                loading={loading === 'quiz'}
                disabled={loading !== null || !canUseText}
              >
                <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                {loading === 'quiz' ? 'Menyusun kuis...' : quiz ? 'Buat kuis baru' : 'Buat kuis'}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Jumlah soal</span>
                <input
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  type="number"
                  min={3}
                  max={30}
                  value={quizCount}
                  onChange={(e) =>
                    setQuizCount(Math.max(3, Math.min(30, Number(e.target.value) || 5)))
                  }
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Tipe soal</span>
                <select
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  value={quizType}
                  onChange={(e) => setQuizType(e.target.value as any)}
                >
                  <option value="campuran">Campuran (PG + esai + variasi)</option>
                  <option value="mc">Pilihan ganda saja</option>
                  <option value="essay">Esai saja</option>
                  <option value="true_false">Benar / Salah saja</option>
                  <option value="short_answer">Isian singkat saja</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Mode jawaban</span>
                <select
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  value={quizMode}
                  onChange={(e) => {
                    setQuizMode(e.target.value as any)
                    setGradedMap({})
                    setResult(null)
                  }}
                >
                  <option value="langsung">Langsung per soal</option>
                  <option value="akhir">Kumpulkan di akhir</option>
                </select>
              </label>
            </div>

            <p className="text-xs text-muted">
              Soal dibuat dari materi ini. Mode langsung memberi umpan balik per soal; nilai akhir
              tetap disimpan saat kamu menekan tombol selesaikan.
            </p>

            {loading === 'quiz' && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label="Sedang menyusun soal kuis..." />
                <p className="mt-2 text-xs text-muted">Soal dibuat berdasarkan materi ini. Mohon tunggu sebentar.</p>
              </div>
            )}

            {!quiz && loading !== 'quiz' && (
              <EmptyState
                title="Belum ada kuis"
                description="Pilih jumlah soal, tipe soal, dan mode jawaban di atas, lalu buat kuis untuk menguji pemahamanmu."
                action={
                  <Button
                    type="button"
                    onClick={genQuiz}
                    disabled={loading !== null || !canUseText}
                  >
                    Buat kuis
                  </Button>
                }
              />
            )}

            {quiz && (
              <div className="space-y-6 border-t border-border pt-5">
                {(() => {
                  const totalPoints = quiz.questions.reduce((s, q) => s + pointsOf(q), 0)
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
                      <span>
                        Total {quiz.questions.length} soal · {totalPoints} poin · Mode:{' '}
                        {quizMode === 'langsung' ? 'langsung per soal' : 'kumpulkan di akhir'}
                      </span>
                      <span>
                        Terjawab:{' '}
                        {
                          quiz.questions.filter(
                            (_, idx) => answers[idx] !== undefined && answers[idx] !== '',
                          ).length
                        }
                        /{quiz.questions.length}
                      </span>
                    </div>
                  )
                })()}

                <div className="space-y-6">
                  {quiz.questions.map((q, i) => {
                    const chosen = answers[i]
                    const per = quizMode === 'langsung' ? gradedMap[i] : result?.per?.[i]
                    const graded = !!per || (quizMode === 'akhir' && !!result)
                    const type =
                      q.type === 'essay' || q.type === 'true_false' || q.type === 'short_answer'
                        ? q.type
                        : 'mc'
                    const pts = pointsOf(q)
                    const typeLabel =
                      type === 'essay'
                        ? 'Esai'
                        : type === 'true_false'
                          ? 'Benar / Salah'
                          : type === 'short_answer'
                            ? 'Isian singkat'
                            : 'Pilihan ganda'

                    function gradeOne() {
                      if (type === 'essay') {
                        const ans = String(answers[i] ?? '').trim()
                        let earned = 0
                        if (ans.length >= 30) earned = pts
                        else if (ans.length >= 10) earned = Math.round(pts * 0.7)
                        else if (ans.length > 0) earned = Math.round(pts * 0.4)
                        const correct = earned >= Math.round(pts * 0.7)
                        setGradedMap((m) => ({
                          ...m,
                          [i]: {
                            type: 'essay',
                            correct,
                            earned,
                            points: pts,
                            userAnswer: ans,
                            sampleAnswer: q.sample_answer || '',
                            explanation: q.explanation || '',
                            topic: q.topic || '',
                          },
                        }))
                      } else if (type === 'short_answer') {
                        const ans = String(answers[i] ?? '').trim()
                        const correct = localCheckShortAnswer(
                          ans,
                          q.sample_answer || '',
                          q.keywords,
                        )
                        setGradedMap((m) => ({
                          ...m,
                          [i]: {
                            type: 'short_answer',
                            correct,
                            earned: correct ? pts : 0,
                            points: pts,
                            userAnswer: ans,
                            sampleAnswer: q.sample_answer || '',
                            keywords: q.keywords || [],
                            explanation: q.explanation || '',
                            topic: q.topic || '',
                          },
                        }))
                      } else {
                        const correct = Number(answers[i]) === Number(q.answer_index)
                        setGradedMap((m) => ({
                          ...m,
                          [i]: {
                            type: 'mc',
                            correct,
                            earned: correct ? pts : 0,
                            points: pts,
                            explanation: q.explanation || '',
                            topic: q.topic || '',
                          },
                        }))
                      }
                    }

                    return (
                      <div
                        key={i}
                        className="tm-q-enter space-y-3 border-b border-border pb-6 last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted">
                            Soal {i + 1} dari {quiz.questions.length} · {typeLabel} · {pts} poin
                          </span>
                          {q.topic && <Badge tone="neutral">{q.topic}</Badge>}
                        </div>

                        <p className="font-display text-lg font-semibold leading-snug text-ink">
                          {q.question}
                        </p>

                        {type === 'essay' ? (
                          <div className="space-y-2">
                            <textarea
                              className="w-full min-h-[110px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                              placeholder="Tulis jawabanmu di sini..."
                              value={typeof chosen === 'string' ? chosen : ''}
                              onChange={(e) => {
                                if (result) return
                                setAnswers((a) => ({ ...a, [i]: e.target.value }))
                                if (quizMode === 'langsung')
                                  setGradedMap((m) => {
                                    const c = { ...m }
                                    delete c[i]
                                    return c
                                  })
                              }}
                              disabled={!!result}
                            />
                            {!graded && (
                              <p className="text-xs text-muted">
                                Jawab singkat tapi jelas sesuai materi.
                              </p>
                            )}
                            {quizMode === 'langsung' && !per && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={gradeOne}
                                disabled={!String(answers[i] || '').trim()}
                              >
                                Cek jawaban
                              </Button>
                            )}
                          </div>
                        ) : type === 'true_false' ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {[
                              { value: true, label: 'Benar', key: 'B' },
                              { value: false, label: 'Salah', key: 'S' },
                            ].map(({ value: v, label, key }) => {
                              const isGraded = !!per || (quizMode === 'akhir' && !!result)
                              const showAsChosen = chosen === v
                              const isRight = isGraded && v === !!q.answer
                              const isWrong = isGraded && showAsChosen && v !== !!q.answer
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  disabled={!!result}
                                  onClick={() => {
                                    if (result) return
                                    setAnswers((a) => ({ ...a, [i]: v }))
                                    if (quizMode === 'langsung') {
                                      const correct = v === !!q.answer
                                      setGradedMap((m) => ({
                                        ...m,
                                        [i]: {
                                          type: 'true_false',
                                          correct,
                                          earned: correct ? pts : 0,
                                          points: pts,
                                          userAnswer: v,
                                          answer: !!q.answer,
                                          explanation: q.explanation || '',
                                          topic: q.topic || '',
                                        },
                                      }))
                                    }
                                  }}
                                  className={`tm-opt flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm ${
                                    isRight
                                      ? 'border-[var(--success)] bg-[var(--success)]/10 text-ink'
                                      : isWrong
                                        ? 'border-[var(--danger)] bg-[var(--danger)]/10 text-ink'
                                        : showAsChosen
                                          ? 'border-accent bg-accent-soft text-ink'
                                          : 'border-border bg-surface text-ink hover:bg-surface-alt'
                                  }`}
                                >
                                  <span
                                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold ${
                                      showAsChosen || isRight
                                        ? 'bg-accent text-white'
                                        : 'bg-surface-alt text-muted'
                                    }`}
                                  >
                                    {key}
                                  </span>
                                  <span className="flex-1 font-medium">{label}</span>
                                  {isRight && (
                                    <span className="text-xs font-semibold text-[var(--success)]">
                                      Benar
                                    </span>
                                  )}
                                  {isWrong && (
                                    <span className="text-xs font-semibold text-[var(--danger)]">
                                      Pilihanmu
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        ) : type === 'short_answer' ? (
                          <div className="space-y-2">
                            <input
                              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                              type="text"
                              placeholder="Tulis jawaban singkat..."
                              value={typeof chosen === 'string' ? chosen : ''}
                              onChange={(e) => {
                                if (result) return
                                setAnswers((a) => ({ ...a, [i]: e.target.value }))
                                if (quizMode === 'langsung')
                                  setGradedMap((m) => {
                                    const c = { ...m }
                                    delete c[i]
                                    return c
                                  })
                              }}
                              disabled={!!result}
                            />
                            {!graded && (
                              <p className="text-xs text-muted">
                                Jawab dengan satu istilah atau frasa singkat.
                              </p>
                            )}
                            {quizMode === 'langsung' && !per && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={gradeOne}
                                disabled={!String(answers[i] || '').trim()}
                              >
                                Cek jawaban
                              </Button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {(q.options || []).map((opt, oi) => {
                              const isGraded = !!per || (quizMode === 'akhir' && !!result)
                              const showAsChosen = oi === chosen
                              const isRight = isGraded && oi === q.answer_index
                              const isWrong = isGraded && showAsChosen && oi !== q.answer_index
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  disabled={!!result}
                                  onClick={() => {
                                    if (result) return
                                    setAnswers((a) => ({ ...a, [i]: oi }))
                                    if (quizMode === 'langsung') {
                                      const correct = oi === Number(q.answer_index)
                                      setGradedMap((m) => ({
                                        ...m,
                                        [i]: {
                                          type: 'mc',
                                          correct,
                                          earned: correct ? pts : 0,
                                          points: pts,
                                          explanation: q.explanation || '',
                                          topic: q.topic || '',
                                        },
                                      }))
                                    }
                                  }}
                                  className={`tm-opt flex w-full items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm ${
                                    isRight
                                      ? 'border-[var(--success)] bg-[var(--success)]/10 text-ink'
                                      : isWrong
                                        ? 'border-[var(--danger)] bg-[var(--danger)]/10 text-ink'
                                        : showAsChosen
                                          ? 'border-accent bg-accent-soft text-ink'
                                          : 'border-border bg-surface text-ink hover:bg-surface-alt'
                                  }`}
                                >
                                  <span
                                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold ${
                                      isRight
                                        ? 'bg-[var(--success)] text-white'
                                        : isWrong
                                          ? 'bg-[var(--danger)] text-white'
                                          : showAsChosen
                                            ? 'bg-accent text-white'
                                            : 'bg-surface-alt text-muted'
                                    }`}
                                  >
                                    {String.fromCharCode(65 + oi)}
                                  </span>
                                  <span className="flex-1">{opt}</span>
                                  {isRight && (
                                    <span className="shrink-0 text-xs font-semibold text-[var(--success)]">
                                      Jawaban benar
                                    </span>
                                  )}
                                  {isWrong && (
                                    <span className="shrink-0 text-xs font-semibold text-[var(--danger)]">
                                      Pilihanmu
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {(per || (quizMode === 'akhir' && result?.per?.[i])) &&
                          (() => {
                            const pRes = per || result?.per?.[i]
                            if (!pRes) return null
                            const pType =
                              pRes.type === 'essay' ||
                              pRes.type === 'true_false' ||
                              pRes.type === 'short_answer'
                                ? pRes.type
                                : 'mc'
                            const chosenBool =
                              typeof pRes.userAnswer === 'boolean'
                                ? pRes.userAnswer
                                : typeof chosen === 'boolean'
                                  ? chosen
                                  : null
                            return (
                              <div className="rounded-lg border border-border bg-surface-alt/70 p-4 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    {pRes.correct ? (
                                      <CheckCircle2
                                        size={17}
                                        strokeWidth={1.8}
                                        className="text-[var(--success)]"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <AlertCircle
                                        size={17}
                                        strokeWidth={1.8}
                                        className="text-[var(--danger)]"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="font-semibold text-ink">
                                      {pRes.correct ? 'Benar / Bagus' : 'Perlu diperbaiki'}
                                    </span>
                                  </div>
                                  <Badge tone={pRes.correct ? 'success' : 'warn'}>
                                    {Number(pRes.earned || 0)}/{Number(pRes.points || pts)} poin
                                  </Badge>
                                </div>

                                <div className="mt-2.5 space-y-1.5 text-ink/90">
                                  {pType === 'essay' || pType === 'short_answer' ? (
                                    <>
                                      <p>
                                        <strong>Jawabanmu:</strong>{' '}
                                        {pRes.userAnswer ? pRes.userAnswer : '(kosong)'}
                                      </p>
                                      {(pRes.sampleAnswer || q.sample_answer) && (
                                        <p>
                                          <strong>Contoh jawaban:</strong>{' '}
                                          {pRes.sampleAnswer || q.sample_answer}
                                        </p>
                                      )}
                                      {q.explanation && (
                                        <p>
                                          <strong>Catatan:</strong> {q.explanation}
                                        </p>
                                      )}
                                    </>
                                  ) : pType === 'true_false' ? (
                                    <>
                                      <p>
                                        <strong>Jawaban benar:</strong>{' '}
                                        {(typeof pRes.answer === 'boolean'
                                          ? pRes.answer
                                          : !!q.answer)
                                          ? 'Benar'
                                          : 'Salah'}
                                      </p>
                                      <p>
                                        <strong>Jawabanmu:</strong>{' '}
                                        {chosenBool === null
                                          ? '(kosong)'
                                          : chosenBool
                                            ? 'Benar'
                                            : 'Salah'}
                                      </p>
                                      {q.explanation && (
                                        <p>
                                          <strong>Catatan:</strong> {q.explanation}
                                        </p>
                                      )}
                                    </>
                                  ) : (
                                    <p>{q.explanation}</p>
                                  )}
                                </div>

                                {!pRes.correct && (
                                  <div className="mt-3">
                                    <Button
                                      type="button"
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => explainSimpler(i)}
                                      loading={simpleLoading === i}
                                    >
                                      {simpleLoading === i
                                        ? 'Menjelaskan...'
                                        : 'Jelaskan lebih sederhana'}
                                    </Button>
                                    {simpleExp[i] && (
                                      <div className="mt-2.5 rounded-md border border-border bg-surface p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                                          Penjelasan lebih sederhana
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
                                          {simpleExp[i]}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })()}
                      </div>
                    )
                  })}
                </div>

                {!result ? (
                  <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                    <Button
                      type="button"
                      onClick={submitQuiz}
                      loading={loading === 'attempt'}
                    >
                      {loading === 'attempt' ? 'Menyimpan nilai...' : 'Selesaikan & simpan nilai'}
                    </Button>
                    <p className="text-xs text-muted">
                      {quizMode === 'langsung'
                        ? 'Cek cepat di tiap soal bersifat sementara. Nilai akhir yang tersimpan ke progres dihitung saat kamu menekan tombol ini.'
                        : 'Jawaban diperiksa otomatis dan nilai akan disimpan ke progres.'}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-5 rounded-lg border border-border bg-surface-alt/70 p-5">
                    <Progress
                      value={Math.round((result.score / Math.max(1, result.total)) * 100)}
                      max={100}
                      ring
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="font-display text-xl font-bold text-ink">Nilai kuis</h3>
                      <p className="text-sm text-muted">
                        Nilai kamu <strong className="text-ink">{result.score}</strong> dari{' '}
                        <strong className="text-ink">{result.total}</strong> poin (
                        {Math.round((result.score / Math.max(1, result.total)) * 100)}%).{' '}
                        {result.score === result.total
                          ? 'Mantap, semua jawaban bagus!'
                          : 'Lihat pembahasan di tiap soal, lalu ulangi topik yang masih lemah.'}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setAnswers({})
                            setResult(null)
                            setSimpleExp({})
                            setGradedMap({})
                          }}
                        >
                          Ulangi kuis ini
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={genQuiz}
                          disabled={loading !== null}
                        >
                          Buat kuis baru
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {weakTopics.length > 0 && (
                  <div className="border-t border-border pt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                      Topik yang perlu diulang (dari riwayat)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {weakTopics.map((t, i) => (
                        <Badge key={i} tone="warn">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* FLASHCARD */}
      {tab === 'flashcard' && (
        <Card className="tm-tab-panel">
          <CardBody className="space-y-5 p-6">
            <div className="flex flex-col gap-4 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-ink">Flashcard</h2>
                  {cards?.length ? <Badge tone="neutral">{cards.length} kartu</Badge> : null}
                </div>
                <p className="max-w-2xl text-sm text-muted">
                  Ulangi istilah dan konsep penting dengan kartu bolak-balik yang cepat dipelajari.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={genCards}
                loading={loading === 'flashcards'}
                disabled={loading !== null || !canUseText}
              >
                <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                {loading === 'flashcards'
                  ? 'Menyusun flashcard...'
                  : cards?.length
                    ? 'Buat ulang'
                    : 'Buat flashcard'}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Jenis kartu</span>
                <select
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  value={cardStyle}
                  onChange={(e) => setCardStyle(e.target.value as any)}
                >
                  <option value="istilah">Istilah → definisi</option>
                  <option value="tanya_jawab">Tanya → jawab</option>
                  <option value="campuran">Campuran</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-ink">Jumlah kartu</span>
                <input
                  className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  type="number"
                  min={4}
                  max={30}
                  value={cardCount}
                  onChange={(e) =>
                    setCardCount(Math.max(4, Math.min(30, Number(e.target.value) || 10)))
                  }
                />
              </label>
            </div>

            {loading === 'flashcards' && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label="Sedang menyusun flashcard..." />
                <p className="mt-2 text-xs text-muted">Kartu belajar sedang dibuat dari materi ini.</p>
              </div>
            )}

            {!cards && loading !== 'flashcards' && (
              <EmptyState
                title="Belum ada flashcard"
                description="Pilih jenis kartu dan jumlah kartu di atas, lalu buat flashcard untuk menghafal istilah penting."
                action={
                  <Button
                    type="button"
                    onClick={genCards}
                    disabled={loading !== null || !canUseText}
                  >
                    Buat flashcard
                  </Button>
                }
              />
            )}

            {cards && cards.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>
                    Kartu {cardIdx + 1} dari {cards.length}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <RotateCw size={13} strokeWidth={1.8} aria-hidden="true" />
                    Klik kartu untuk membalik
                  </span>
                </div>

                <div className="tm-fc-scene">
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    aria-pressed={flipped}
                    aria-label={
                      flipped
                        ? 'Sisi belakang flashcard, klik untuk kembali'
                        : 'Sisi depan flashcard, klik untuk balik'
                    }
                    className={`tm-fc-card w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                      flipped ? 'is-flipped' : ''
                    }`}
                  >
                    <div className="tm-fc-face tm-fc-front flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-border bg-bg px-6 py-10 text-center shadow-sm">
                      <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                        {cardStyle === 'tanya_jawab' ? 'Pertanyaan' : 'Istilah / Konsep'}
                      </span>
                      <p className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
                        {cards[cardIdx].front}
                      </p>
                    </div>
                    <div className="tm-fc-face tm-fc-back flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-accent/40 bg-accent-soft px-6 py-10 text-center shadow-sm">
                      <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                        Definisi / Jawaban
                      </span>
                      <p className="mt-3 text-base font-medium leading-relaxed text-ink sm:text-lg">
                        {cards[cardIdx].back}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCardIdx((i) => Math.max(0, i - 1))
                      setFlipped(false)
                    }}
                    disabled={cardIdx === 0}
                  >
                    <ChevronLeft size={15} strokeWidth={1.8} aria-hidden="true" />
                    Sebelumnya
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setCardIdx((i) => Math.min(cards.length - 1, i + 1))
                      setFlipped(false)
                    }}
                    disabled={cardIdx === cards.length - 1}
                  >
                    Berikutnya
                    <ChevronRight size={15} strokeWidth={1.8} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* TANYA TUTOR */}
      {tab === 'tutor' && (
        <Card className="tm-tab-panel">
          <CardBody className="space-y-4 p-6">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Tanya Tutor</h2>
              <p className="text-sm text-muted">
                Tanya jawab berdasarkan isi materi. Jika di luar materi, tutor akan memberi tahu.
              </p>
            </div>

            <div className="flex min-h-[300px] max-h-[480px] flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-bg p-4">
              {messages.length === 0 && (
                <div className="max-w-[85%] self-start rounded-lg border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-ink">
                  {canUseText
                    ? `Halo! Aku tutor untuk materi "${material.title}". Tanyakan apa saja yang ada di materi ini.`
                    : 'Tutor butuh teks materi yang cukup. Unggah ulang file yang berisi teks agar tanya jawab bisa dimulai.'}
                </div>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'self-end bg-accent text-white'
                      : 'self-start border border-border bg-surface text-ink'
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {loading === 'chat' && (
                <div className="self-start rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-muted">
                  Tutor sedang menjawab...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="flex items-end gap-2">
              <textarea
                className="min-h-[48px] max-h-[140px] flex-1 rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                placeholder={
                  canUseText
                    ? 'Contoh: Jelaskan poin utama materi ini dengan bahasa sederhana'
                    : 'Teks materi belum cukup untuk tanya jawab'
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendChat()
                  }
                }}
                disabled={!canUseText || loading === 'chat'}
              />
              <Button
                type="button"
                onClick={sendChat}
                loading={loading === 'chat'}
                disabled={!canUseText || !draft.trim()}
              >
                <Send size={15} strokeWidth={1.8} aria-hidden="true" />
                Kirim
              </Button>
            </div>
            <p className="text-xs text-muted">
              Tutor menjawab berdasarkan materi yang kamu unggah. Tekan Enter untuk kirim,
              Shift+Enter untuk baris baru.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
