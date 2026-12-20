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
  Dialog,
} from '@/components/ui'

type Material = {
  id: string
  title: string
  fileName: string | null
  fileType: string | null
  extractedText: string
  createdAt: string
}
type Summary = { poin_utama: string[]; ringkasan: string; topik?: string[]; visual_svg?: string; visual_caption?: string } | null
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
  image_url?: string
  image_caption?: string
  image_storage_path?: string
  image_svg?: string
}
type Quiz = { id: string; questions: QuizQ[] } | null
type Flashcard = { front: string; back: string; visual_svg?: string; visual_caption?: string }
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
  initialSetup,
}: {
  material: Material
  initialSummary: Summary
  initialQuiz: Quiz
  initialFlashcards: Flashcard[] | null
  initialMessages: Msg[]
  initialAttempts: Attempt[]
  initialTab?: TabKey
  initialSetup?: boolean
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
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  // settings
  const [summaryDepth, setSummaryDepth] = useState<'ringkas' | 'sedang' | 'mendalam'>('sedang')
  const [summaryFormat, setSummaryFormat] = useState<'per_bagian' | 'poin' | 'peta_konsep' | 'paragraf_poin'>(
    'per_bagian',
  )
  const [summaryInstruction, setSummaryInstruction] = useState('')
  const [quizCount, setQuizCount] = useState<number>(8)
  const [quizTypes, setQuizTypes] = useState<string[]>(['mc','essay','true_false','short_answer'])
  const [quizMode, setQuizMode] = useState<'langsung' | 'akhir'>('langsung')
  const [quizInstruction, setQuizInstruction] = useState('')
  const [cardCount, setCardCount] = useState<number>(12)
  const [cardStyles, setCardStyles] = useState<string[]>(['istilah','tanya_jawab','konsep_contoh','rumus_fakta'])
  const [cardInstruction, setCardInstruction] = useState('')
  const [showSummarySettings, setShowSummarySettings] = useState(false)
  const [showQuizSettings, setShowQuizSettings] = useState(false)
  const [showFlashSettings, setShowFlashSettings] = useState(false)
  const [genProgress, setGenProgress] = useState<string>('')

  // quiz state
  const [answers, setAnswers] = useState<Record<number, number | string | boolean>>({})
  const [result, setResult] = useState<{ score: number; total: number; per: any[] } | null>(null)
  const [gradedMap, setGradedMap] = useState<Record<number, any>>({})
  const [simpleExp, setSimpleExp] = useState<Record<number, string>>({})
  const [simpleLoading, setSimpleLoading] = useState<number | null>(null)
  const [qIndex, setQIndex] = useState(0)
  const [qOrder, setQOrder] = useState<number[]>(() => (initialQuiz?.questions || []).map((_: any, i: number) => i))
  const [flagged, setFlagged] = useState<Record<number, boolean>>({})

  // flashcard state
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // chat
  const [draft, setDraft] = useState('')
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  // setup / set belajar
  const [setupMode, setSetupMode] = useState(!!initialSetup && (!initialSummary && !initialQuiz && !initialFlashcards))
  const [setName, setSetName] = useState(material.title)
  const [savingName, setSavingName] = useState(false)
  const [pickSummary, setPickSummary] = useState(true)
  const [pickQuiz, setPickQuiz] = useState(true)
  const [pickCards, setPickCards] = useState(true)
  const [setupRunning, setSetupRunning] = useState<string | null>(null)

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
        instruction: summaryInstruction.trim() || undefined,
      })
      setSummary(data.summary)
      const msg = 'Ringkasan berhasil dibuat.'
      setNotice(msg)
      toast.show(msg, 'success')
      return true
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
      return false
    } finally {
      setLoading(null)
    }
  }

  async function genQuiz(append = false) {
    setErr('')
    if (!append) setNotice('')
    setLoading('quiz')
    const target = Math.max(1, Math.round(quizCount))
    const textLen = (material.extractedText || '').trim().length
    const preWarn = textLen > 0 && target > 20 && textLen < target * 120
      ? `Materi ini tergolong pendek (~${Math.max(1, Math.round(textLen / 5))} kata) untuk ${target} soal. Hasil bisa berulang/kurang bervariasi.`
      : ''
    try {
      const batchSize = 15
      let remaining = target
      let all: any[] = append && quiz?.questions ? [...quiz.questions] : []
      let lastQuizId = append && quiz?.id ? quiz.id : ''
      const warnings: string[] = []
      while (remaining > 0) {
        const n = Math.min(batchSize, remaining)
        setGenProgress(`Menyusun soal ${all.length + 1}-${all.length + n} dari ${(append ? all.length : 0) + target}...`)
        const data = await postJson(`/api/materials/${material.id}/quiz`, {
          count: n,
          types: quizTypes.length ? quizTypes : ['mc','essay','true_false','short_answer'],
          type: quizTypes.length === 1 ? quizTypes[0] : 'campuran',
          instruction: quizInstruction.trim() || undefined,
        })
        const qs = Array.isArray(data.questions) ? data.questions : []
        all = [...all, ...qs]
        if (data.quizId) lastQuizId = data.quizId
        if (data.warning) warnings.push(String(data.warning))
        remaining -= n
        if (qs.length === 0) break
        if (qs.length < Math.min(3, n) && remaining > 0) {
          warnings.push('AI berhenti lebih awal dari jumlah yang diminta. Kamu bisa klik "Tambah soal" untuk melanjutkan.')
          break
        }
      }
      if (all.length === 0) throw new Error('AI gagal membuat soal. Coba lagi.')
      setQuiz({ id: lastQuizId, questions: all })
      setAnswers({})
      setResult(null)
      setSimpleExp({})
      setGradedMap({})
      setQIndex(0)
      setQOrder(all.map((_: any, i: number) => i))
      setFlagged({})
      const warn = [...(preWarn ? [preWarn] : []), ...warnings].join(' ')
      const partial = all.length < ((append ? (quiz?.questions?.length || 0) : 0) + target) ? ` (terbuat ${all.length} dari target ${(append ? (quiz?.questions?.length || 0) : 0) + target})` : ''
      const msg = warn ? `Kuis berhasil dibuat${partial}, tapi ada catatan.` : `Kuis berhasil dibuat${partial}.`
      setNotice(warn ? `${msg} ${warn}` : msg)
      if (warn) toast.show('Kuis dibuat, tapi ada catatan.', 'danger')
      else toast.show(msg, 'success')
      setShowQuizSettings(false)
      return { ok: true, warning: warn }
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
      return { ok: false }
    } finally {
      setLoading(null)
      setGenProgress('')
    }
  }

  async function genCards(append = false) {
    setErr('')
    if (!append) setNotice('')
    setLoading('flashcards')
    const target = Math.max(1, Math.round(cardCount))
    const textLen = (material.extractedText || '').trim().length
    const preWarn = textLen > 0 && target > 30 && textLen < target * 60
      ? `Materi ini tergolong pendek (~${Math.max(1, Math.round(textLen / 5))} kata) untuk ${target} kartu. Hasil bisa berulang.`
      : ''
    try {
      const batchSize = 20
      let remaining = target
      let all: any[] = append && cards ? [...cards] : []
      const warnings: string[] = []
      while (remaining > 0) {
        const n = Math.min(batchSize, remaining)
        setGenProgress(`Menyusun kartu ${all.length + 1}-${all.length + n} dari ${(append ? all.length : 0) + target}...`)
        const data = await postJson(`/api/materials/${material.id}/flashcards`, {
          styles: cardStyles.length ? cardStyles : ['istilah','tanya_jawab','konsep_contoh','rumus_fakta'],
          style: cardStyles.length === 1 ? cardStyles[0] : 'campuran',
          count: n,
          instruction: cardInstruction.trim() || undefined,
        })
        const cs = Array.isArray(data.cards) ? data.cards : []
        all = [...all, ...cs]
        if (data.warning) warnings.push(String(data.warning))
        remaining -= n
        if (cs.length === 0) break
        if (cs.length < Math.min(3, n) && remaining > 0) {
          warnings.push('AI berhenti lebih awal dari jumlah yang diminta. Kamu bisa klik "Tambah kartu" untuk melanjutkan.')
          break
        }
      }
      if (all.length === 0) throw new Error('AI gagal membuat flashcard. Coba lagi.')
      setCards(all)
      if (!append) { setCardIdx(0); setFlipped(false) }
      const warn = [...(preWarn ? [preWarn] : []), ...warnings].join(' ')
      const partial = all.length < ((append ? (cards?.length || 0) : 0) + target) ? ` (terbuat ${all.length} dari target ${(append ? (cards?.length || 0) : 0) + target})` : ''
      const msg = warn ? `Flashcard berhasil dibuat${partial}, tapi ada catatan.` : `Flashcard berhasil dibuat${partial}.`
      setNotice(warn ? `${msg} ${warn}` : msg)
      if (warn) toast.show('Flashcard dibuat, tapi ada catatan.', 'danger')
      else toast.show(msg, 'success')
      setShowFlashSettings(false)
      return { ok: true as const, warning: warn }
    } catch (e: any) {
      setErr(e.message)
      toast.show(e.message, 'danger')
      return { ok: false as const }
    } finally {
      setLoading(null)
      setGenProgress('')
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

  async function saveSetName() {
    const next = setName.trim()
    if (!next) { toast.show('Nama set belajar tidak boleh kosong.', 'danger'); return }
    if (next === material.title) return
    setSavingName(true)
    try {
      const res = await fetch(`/api/materials/${material.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal menyimpan nama.')
      material.title = next
      toast.show('Nama set belajar disimpan.', 'success')
      router.refresh()
    } catch (e: any) {
      toast.show(e.message || 'Gagal menyimpan nama.', 'danger')
    } finally {
      setSavingName(false)
    }
  }

  const [showResetAll, setShowResetAll] = useState(false)
  const [resetOpts, setResetOpts] = useState({ summary: true, flashcards: true, quiz: true, chat: false, attempts: false })
  const [clearing, setClearing] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState<null | 'summary' | 'flashcards' | 'quiz' | 'chat'>(null)

  async function clearOne(kind: 'summary' | 'flashcards' | 'quiz' | 'chat') {
    setClearing(kind)
    try {
      const endpoint = kind === 'summary' ? 'summary' : kind === 'flashcards' ? 'flashcards' : kind === 'quiz' ? 'quiz' : 'chat'
      const res = await fetch(`/api/materials/${material.id}/${endpoint}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal menghapus.')
      if (kind === 'summary') setSummary(null)
      if (kind === 'flashcards') { setCards(null); setCardIdx(0); setFlipped(false) }
      if (kind === 'quiz') { setQuiz(null); setAnswers({}); setResult(null); setSimpleExp({}); setGradedMap({}); setQIndex(0); setQOrder([]); setFlagged({}) }
      if (kind === 'chat') setMessages([])
      setConfirmClear(null)
      toast.show(
        kind === 'summary' ? 'Ringkasan dihapus.' :
        kind === 'flashcards' ? 'Flashcard dihapus.' :
        kind === 'quiz' ? 'Draf kuis dihapus.' : 'Riwayat chat dibersihkan.',
        'success',
      )
    } catch (e: any) {
      toast.show(e.message || 'Gagal menghapus.', 'danger')
    } finally {
      setClearing(null)
    }
  }

  async function resetSelected() {
    const picked = Object.entries(resetOpts).filter(([, v]) => v).map(([k]) => k)
    if (picked.length === 0) { toast.show('Pilih minimal satu item untuk direset.', 'danger'); return }
    setClearing('all')
    try {
      const res = await fetch(`/api/materials/${material.id}/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resetOpts),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mereset.')
      if (resetOpts.summary) setSummary(null)
      if (resetOpts.flashcards) { setCards(null); setCardIdx(0); setFlipped(false) }
      if (resetOpts.quiz) { setQuiz(null); setAnswers({}); setResult(null); setSimpleExp({}); setGradedMap({}); setQIndex(0); setQOrder([]); setFlagged({}) }
      if (resetOpts.chat) setMessages([])
      toast.show('Data yang dipilih berhasil direset.', 'success')
      setShowResetAll(false)
      setResetOpts({ summary: true, flashcards: true, quiz: true, chat: false, attempts: false })
      router.refresh()
    } catch (e: any) {
      toast.show(e.message || 'Gagal mereset.', 'danger')
    } finally {
      setClearing(null)
    }
  }

  async function runSetup() {
    if (!pickSummary && !pickQuiz && !pickCards) {
      toast.show('Pilih minimal satu hasil belajar untuk disiapkan.', 'danger')
      return
    }
    setErr('')
    setNotice('')
    const nameTrim = setName.trim()
    if (nameTrim && nameTrim !== material.title) {
      await saveSetName()
    }
    const done: string[] = []
    if (pickSummary) {
      setSetupRunning('Menyusun ringkasan...')
      const ok = await genSummary()
      if (ok) done.push('Ringkasan')
    }
    let quizWarning: string | undefined
    if (pickQuiz) {
      setSetupRunning('Menyusun kuis...')
      const res = await genQuiz()
      if (res.ok) done.push('Kuis')
      quizWarning = res.warning
    }
    if (pickCards) {
      setSetupRunning('Menyusun flashcard...')
      const ok = await genCards()
      if (ok) done.push('Flashcard')
    }
    setSetupRunning(null)
    if (done.length) {
      setSetupMode(false)
      const msg = `Draf siap: ${done.join(', ')}.${quizWarning ? ' Catatan: ' + quizWarning : ''}`
      setNotice(msg)
      if (!quizWarning) toast.show(msg, 'success')
      if (done.includes('Ringkasan')) setTab('ringkasan')
      else if (done.includes('Kuis')) setTab('kuis')
      else if (done.includes('Flashcard')) setTab('flashcard')
    }
  }

  async function deleteMaterial() {
    setErr('')
    setNotice('')
    setDeleting(true)
    try {
      const res = await fetch(`/api/materials/${material.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Gagal menghapus materi.')
      setConfirmDeleteOpen(false)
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
      <Dialog
        open={showResetAll}
        onClose={() => { if (clearing !== 'all') setShowResetAll(false) }}
        title="Reset set belajar"
        description="Pilih hasil yang ingin dihapus/dibuat ulang dari awal. Materi asli tidak dihapus."
        icon={<RotateCw size={20} strokeWidth={1.8} aria-hidden="true" />}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowResetAll(false)} disabled={clearing === 'all'}>Batal</Button>
            <Button type="button" variant="danger" onClick={() => { void resetSelected() }} loading={clearing === 'all'} disabled={clearing === 'all'}>Reset yang dipilih</Button>
          </>
        }
      >
        <div className="space-y-2 text-sm">
          {[
            ['summary','Ringkasan', 'Hapus ringkasan yang tersimpan.'],
            ['flashcards','Flashcard', 'Hapus semua kartu flashcard materi ini.'],
            ['quiz','Draf kuis', 'Hapus soal kuis yang tersimpan.'],
            ['chat','Riwayat chat tutor', 'Hapus percakapan tutor untuk materi ini.'],
            ['attempts','Riwayat nilai kuis', 'Hapus progres/nilai kuis.'],
          ].map(([key, label, desc]) => (
            <label key={key} className={`flex items-start gap-3 rounded-md border px-3 py-2.5 ${(resetOpts as any)[key] ? 'border-accent/40 bg-accent-soft/20' : 'border-border bg-surface'}`}>
              <input type="checkbox" className="mt-1" checked={(resetOpts as any)[key]} onChange={(e)=> setResetOpts((p)=> ({...p, [key]: e.target.checked}))} disabled={clearing === 'all'} />
              <span>
                <span className="block font-medium text-ink">{label}{key === 'attempts' ? <span className="ml-1 font-normal text-muted">(default mati)</span> : ''}</span>
                <span className="block text-xs text-muted">{desc}</span>
              </span>
            </label>
          ))}
          <p className="pt-1 text-xs text-muted">Aman: materi asli tetap ada. Kamu bisa generate ulang setelah reset.</p>
        </div>
      </Dialog>

      <Dialog
        open={!!confirmClear}
        onClose={() => { if (!clearing) setConfirmClear(null) }}
        title={confirmClear === 'summary' ? 'Hapus ringkasan?' : confirmClear === 'flashcards' ? 'Hapus flashcard?' : confirmClear === 'quiz' ? 'Hapus draf kuis?' : 'Bersihkan riwayat chat?'}
        description={confirmClear === 'summary' ? 'Ringkasan yang tersimpan untuk materi ini akan dihapus. Kamu bisa membuat ulang kapan saja.' : confirmClear === 'flashcards' ? 'Semua kartu flashcard materi ini akan dihapus. Kamu bisa membuat ulang kapan saja.' : confirmClear === 'quiz' ? 'Draf soal kuis akan dihapus. Riwayat nilai/progres tidak ikut dihapus.' : 'Percakapan tutor untuk materi ini akan dibersihkan.'}
        icon={<Trash2 size={20} strokeWidth={1.8} aria-hidden="true" />}
        tone="danger"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setConfirmClear(null)} disabled={!!clearing}>Batal</Button>
            <Button type="button" variant="danger" onClick={() => { if (confirmClear) void clearOne(confirmClear) }} loading={!!clearing && clearing !== 'all'} disabled={!!clearing}>Hapus</Button>
          </>
        }
      />

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => { if (!deleting) setConfirmDeleteOpen(false) }}
        tone="danger"
        icon={<Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />}
        title="Hapus materi ini?"
        description={`"${material.title}" akan dihapus permanen. Ringkasan, kuis, flashcard, chat, dan progres belajar yang terkait juga ikut dihapus.`}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setConfirmDeleteOpen(false)} disabled={deleting}>
              Batal
            </Button>
            <Button type="button" variant="danger" onClick={deleteMaterial} loading={deleting}>
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              {deleting ? 'Menghapus...' : 'Ya, hapus materi'}
            </Button>
          </>
        }
      >
        <div className="rounded-md border border-[var(--danger)]/15 bg-[var(--danger)]/5 px-3 py-2 text-xs text-muted">
          Tindakan ini tidak bisa dibatalkan.
        </div>
      </Dialog>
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
              <span>{material.fileType === 'paket' ? 'PAKET GABUNGAN' : (material.fileType || 'MATERI').toUpperCase()}</span>
              {materialDate && (
                <>
                  <span className="hidden text-border sm:inline" aria-hidden="true">•</span>
                  <span>Ditambahkan {materialDate}</span>
                </>
              )}
            </div>
            {material.fileType === 'paket' && (
              <p className="mt-2 text-xs text-muted">
                Materi ini adalah gabungan beberapa file/catatan. Ringkasan, kuis, dan flashcard dibuat dari keseluruhan isi paket.
              </p>
            )}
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
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={loading !== null || deleting}
            >
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              Hapus materi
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
              ? `${textLength.toLocaleString('id-ID')} karakter teks terbaca.`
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

      {/* Setup / Set belajar wizard */}
      {setupMode ? (
        <Card className="border-accent/30 bg-surface">
          <CardBody className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Set belajar</p>
                <h2 className="font-display text-xl font-bold text-ink">Siapkan draf belajarmu</h2>
                <p className="max-w-2xl text-sm text-muted">
                  Pilih hasil yang mau dibuat sekarang. Kamu bisa beri instruksi opsional supaya hasilnya sesuai cara belajarmu. Draf akan tersimpan di materi ini.
                </p>
              </div>
              <Badge tone={canUseText ? 'success' : 'warn'}>{canUseText ? 'Teks siap' : 'Teks kurang'}</Badge>
            </div>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-ink">Nama set belajar / draf</span>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  value={setName}
                  onChange={(e) => setSetName(e.target.value)}
                  placeholder="Contoh: Set Belajar Basis Data (Pertemuan 1-10)"
                  disabled={!!setupRunning || savingName}
                />
                <Button type="button" variant="secondary" size="sm" onClick={saveSetName} loading={savingName} disabled={!!setupRunning || setName.trim() === material.title}>
                  Simpan nama
                </Button>
              </div>
            </label>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className={`rounded-lg border p-4 ${pickSummary ? 'border-accent/40 bg-accent-soft/20' : 'border-border bg-surface-alt/20'}`}>
                <label className="flex items-start gap-2 text-sm font-semibold text-ink">
                  <input type="checkbox" className="mt-1" checked={pickSummary} onChange={(e)=>setPickSummary(e.target.checked)} disabled={!!setupRunning} />
                  <span>Ringkasan <span className="font-normal text-muted">(draf)</span></span>
                </label>
                <div className="mt-3 space-y-2 text-sm">
                  <select className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm" value={summaryDepth as any} onChange={(e)=>setSummaryDepth(e.target.value as any)} disabled={!!setupRunning || !pickSummary}>
                    <option value="ringkas">Ringkas (inti cepat)</option>
                    <option value="sedang">Per topik/bab (disarankan)</option>
                    <option value="mendalam">Mendalam (detail terstruktur)</option>
                  </select>
                  <select className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm" value={summaryFormat} onChange={(e)=>setSummaryFormat(e.target.value as any)} disabled={!!setupRunning || !pickSummary}>
                    <option value="per_bagian">Per topik/bab (paling rapi)</option>
                    <option value="poin">Poin-poin penting</option>
                    <option value="peta_konsep">Peta konsep (teks)</option>
                    <option value="paragraf_poin">Paragraf + poin</option>
                  </select>
                  <textarea className="min-h-[68px] w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-ink placeholder:text-muted/80" placeholder="Instruksi opsional, contoh: buat per pertemuan, fokus definisi & contoh soal." value={summaryInstruction} onChange={(e)=>setSummaryInstruction(e.target.value)} disabled={!!setupRunning || !pickSummary} />
                </div>
              </div>

              <div className={`rounded-lg border p-4 ${pickQuiz ? 'border-accent/40 bg-accent-soft/20' : 'border-border bg-surface-alt/20'}`}>
                <label className="flex items-start gap-2 text-sm font-semibold text-ink">
                  <input type="checkbox" className="mt-1" checked={pickQuiz} onChange={(e)=>setPickQuiz(e.target.checked)} disabled={!!setupRunning} />
                  <span>Kuis <span className="font-normal text-muted">(draf)</span></span>
                </label>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min={1} className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm" value={quizCount} onChange={(e)=>setQuizCount(Math.max(1, Number(e.target.value)||1))} disabled={!!setupRunning || !pickQuiz} />
                    <div className="col-span-1 flex flex-wrap gap-1.5 text-[11px] text-muted">
                      {[
                        ['mc','PG'],['essay','Esai'],['true_false','B/S'],['short_answer','Isian']
                      ].map(([val,label]) => (
                        <label key={val} className={`inline-flex items-center gap-1 rounded border px-1.5 py-1 ${quizTypes.includes(val) ? 'border-accent/40 bg-accent-soft/30 text-ink' : 'border-border bg-surface'}`}>
                          <input type="checkbox" checked={quizTypes.includes(val)} disabled={!!setupRunning || !pickQuiz} onChange={(e)=> setQuizTypes((prev)=> e.target.checked ? Array.from(new Set([...prev,val])) : prev.filter(x=>x!==val))} />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <textarea className="min-h-[68px] w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-ink placeholder:text-muted/80" placeholder="Instruksi opsional, contoh: fokus pemahaman konsep, bukan hafalan fakta. Sertakan pertanyaan sebab-akibat. Bisa juga: sertakan soal bergambar dari materi jika ada." value={quizInstruction} onChange={(e)=>setQuizInstruction(e.target.value)} disabled={!!setupRunning || !pickQuiz} />
                </div>
              </div>

              <div className={`rounded-lg border p-4 ${pickCards ? 'border-accent/40 bg-accent-soft/20' : 'border-border bg-surface-alt/20'}`}>
                <label className="flex items-start gap-2 text-sm font-semibold text-ink">
                  <input type="checkbox" className="mt-1" checked={pickCards} onChange={(e)=>setPickCards(e.target.checked)} disabled={!!setupRunning} />
                  <span>Flashcard <span className="font-normal text-muted">(draf)</span></span>
                </label>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min={1} className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm" value={cardCount} onChange={(e)=>setCardCount(Math.max(1, Number(e.target.value)||1))} disabled={!!setupRunning || !pickCards} />
                    <div className="col-span-1 flex flex-wrap gap-1.5 text-[11px] text-muted">
                      {[
                        ['istilah','Istilah'],['tanya_jawab','Tanya-jawab'],['konsep_contoh','Konsep-contoh'],['rumus_fakta','Rumus/Fakta']
                      ].map(([val,label]) => (
                        <label key={val} className={`inline-flex items-center gap-1 rounded border px-1.5 py-1 ${cardStyles.includes(val) ? 'border-accent/40 bg-accent-soft/30 text-ink' : 'border-border bg-surface'}`}>
                          <input type="checkbox" checked={cardStyles.includes(val)} disabled={!!setupRunning || !pickCards} onChange={(e)=> setCardStyles((prev)=> e.target.checked ? Array.from(new Set([...prev,val])) : prev.filter(x=>x!==val))} />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <textarea className="min-h-[68px] w-full rounded-md border border-border bg-surface px-2.5 py-2 text-xs text-ink placeholder:text-muted/80" placeholder="Instruksi opsional, contoh: fokus istilah penting, rumus, dan definisi singkat." value={cardInstruction} onChange={(e)=>setCardInstruction(e.target.value)} disabled={!!setupRunning || !pickCards} />
                </div>
              </div>
            </div>

            {setupRunning && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label={setupRunning} />
                <p className="mt-2 text-xs text-muted">Draf sedang disiapkan. Ini bisa memakan waktu beberapa saat untuk materi besar.</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button type="button" onClick={runSetup} loading={!!setupRunning} disabled={!canUseText || !!setupRunning}>
                Buat draf belajar
              </Button>
              <Button type="button" variant="secondary" onClick={() => setSetupMode(false)} disabled={!!setupRunning}>
                Lewati, atur manual
              </Button>
              <p className="text-xs text-muted">Kamu tetap bisa generate ulang per fitur nanti.</p>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-alt/30 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-semibold text-ink">Set belajar:</span>
            <span>{material.title}</span>
            <span className="text-border">?</span>
            <span>{[summary ? 'Ringkasan siap' : null, quiz ? 'Kuis siap' : null, cards?.length ? 'Flashcard siap' : null].filter(Boolean).join(' ? ') || 'Belum ada draf, buat dari tab di bawah atau siapkan sekaligus.'}</span>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setSetupMode(true)} disabled={loading !== null}>
            {summary || quiz || cards?.length ? 'Atur ulang draf' : 'Siapkan draf'}
          </Button>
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
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowSummarySettings(true)} disabled={loading !== null}>
                  <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                  Pengaturan
                </Button>
                <Button type="button" size="sm" onClick={genSummary} loading={loading === 'summary'} disabled={loading !== null || !canUseText}>
                  {loading === 'summary' ? 'Menyusun ringkasan...' : summary ? 'Buat ulang' : 'Buat ringkasan'}
                </Button>
              </div>
            </div>

            <Dialog open={showSummarySettings} onClose={() => setShowSummarySettings(false)} title="Pengaturan Ringkasan" description="Atur tingkat detail, format, dan instruksi. Bisa minta visual/diagram juga.">
              <div className="space-y-5">
                <div className="grid items-start gap-4 sm:grid-cols-2">
                  <label className="flex min-w-0 flex-col gap-1.5 text-sm">
                    <span className="font-medium leading-5 text-ink">Tingkat ringkasan</span>
                    <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none" value={summaryDepth} onChange={(e) => setSummaryDepth(e.target.value as any)}>
                      <option value="ringkas">Ringkas (inti cepat)</option>
                      <option value="sedang">Per topik/bab (disarankan)</option>
                      <option value="mendalam">Mendalam (detail terstruktur)</option>
                    </select>
                  </label>
                  <label className="flex min-w-0 flex-col gap-1.5 text-sm">
                    <span className="font-medium leading-5 text-ink">Format</span>
                    <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none" value={summaryFormat} onChange={(e) => setSummaryFormat(e.target.value as any)}>
                      <option value="per_bagian">Per topik/bab (paling rapi)</option>
                      <option value="poin">Poin-poin penting</option>
                      <option value="peta_konsep">Peta konsep (teks)</option>
                      <option value="paragraf_poin">Paragraf + poin</option>
                    </select>
                  </label>
                </div>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-ink">Instruksi (opsional)</span>
                  <textarea className="min-h-[96px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Contoh: fokus ke definisi, rumus, dan contoh soal. Buat per pertemuan. Sertakan diagram/visual sederhana jika membantu." value={summaryInstruction} onChange={(e) => setSummaryInstruction(e.target.value)} />
                  <span className="text-xs text-muted">Bisa minta visual/diagram. AI akan coba membuat visual SVG sederhana yang relevan (best-effort) dan memberi peringatan kalau tidak bisa.</span>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div>
                    {summary && (
                      <Button type="button" variant="ghost" className="text-danger hover:bg-danger-soft/40" onClick={() => { setShowSummarySettings(false); setConfirmClear('summary') }} disabled={loading !== null || clearing !== null}>
                        <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                        Hapus ringkasan
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="secondary" onClick={() => setShowSummarySettings(false)}>Tutup</Button>
                    <Button type="button" onClick={() => { void genSummary() }} loading={loading === 'summary'} disabled={loading !== null || !canUseText}>{loading === 'summary' ? 'Menyusun...' : (summary ? 'Buat ulang ringkasan' : 'Buat ringkasan')}</Button>
                  </div>
                </div>
              </div>
            </Dialog>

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

                {(summary as any).visual_svg && (
                  <figure className="space-y-2 border-t border-border pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">Visual pendukung</p>
                    <div className="max-w-full overflow-auto rounded-lg border border-border bg-white p-3 dark:bg-surface" role="img" aria-label={(summary as any).visual_caption || 'Visual ringkasan'} dangerouslySetInnerHTML={{ __html: (summary as any).visual_svg }} />
                    {(summary as any).visual_caption && <figcaption className="text-xs text-muted">{(summary as any).visual_caption}</figcaption>}
                  </figure>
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
                  Uji pemahamanmu dengan soal dari materi ini. Atur pengaturan lewat tombol Pengaturan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowQuizSettings(true)} disabled={loading !== null}>
                  <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                  Pengaturan
                </Button>
                <Button type="button" size="sm" onClick={() => { void genQuiz(false) }} loading={loading === 'quiz'} disabled={loading !== null || !canUseText}>
                  {loading === 'quiz' ? 'Menyusun kuis...' : quiz ? 'Buat kuis baru' : 'Buat kuis'}
                </Button>
                {quiz && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => { void genQuiz(true) }} disabled={loading !== null || !canUseText}>
                    Tambah soal
                  </Button>
                )}
              </div>
            </div>

            <Dialog open={showQuizSettings} onClose={() => setShowQuizSettings(false)} title="Pengaturan Kuis" description="Pilih jumlah, tipe soal (bisa lebih dari satu), mode, dan instruksi. Tanpa batas jumlah ? kalau AI kepotong, kamu bisa klik Tambah soal.">
              <div className="space-y-5">
                <div className="grid items-start gap-4 sm:grid-cols-2">
                  <label className="flex min-w-0 flex-col gap-1.5 text-sm">
                    <span className="font-medium leading-5 text-ink">Jumlah soal <span className="font-normal text-muted">(bebas)</span></span>
                    <input className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" type="number" min={1} value={quizCount} onChange={(e) => setQuizCount(Math.max(1, Number(e.target.value) || 1))} />
                    <span className="text-xs leading-5 text-muted">Tanpa batas keras. Kalau materi pendek & jumlah besar, hasil bisa berulang (sistem akan memberi peringatan).</span>
                  </label>
                  <label className="flex min-w-0 flex-col gap-1.5 text-sm">
                    <span className="font-medium leading-5 text-ink">Mode jawaban</span>
                    <select className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" value={quizMode} onChange={(e) => { setQuizMode(e.target.value as any); setGradedMap({}); setResult(null) }}>
                      <option value="langsung">Langsung per soal</option>
                      <option value="akhir">Kumpulkan di akhir</option>
                    </select>
                    <span className="text-xs leading-5 text-muted">Pilih kapan koreksi ditampilkan.</span>
                  </label>
                </div>
                <div className="space-y-2 text-sm">
                  <span className="font-medium text-ink">Tipe soal (centang satu atau lebih)</span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ['mc','Pilihan ganda'],['essay','Esai'],['true_false','Benar / Salah'],['short_answer','Isian singkat']
                    ].map(([val,label]) => {
                      const active = quizTypes.includes(val)
                      return (
                        <label key={val} className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${active ? 'border-accent/50 bg-accent-soft/30 text-ink' : 'border-border bg-surface text-muted hover:bg-surface-alt'}`}>
                          <input type="checkbox" checked={active} onChange={(e)=> setQuizTypes((prev)=> e.target.checked ? Array.from(new Set([...prev,val])) : prev.filter(x=>x!==val))} />
                          <span>{label}</span>
                        </label>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted">Kalau lebih dari satu dicentang, soal akan dicampur sesuai pilihan.</p>
                </div>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-ink">Instruksi kuis (opsional)</span>
                  <textarea className="min-h-[90px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Contoh: fokus pemahaman konsep. Sertakan soal sebab-akibat. Sertakan soal bergambar/visual jika relevan." value={quizInstruction} onChange={(e) => setQuizInstruction(e.target.value)} />
                  <span className="text-xs text-muted">Boleh minta gambar/visual. Kalau gambar ada di materi akan dipakai; kalau tidak memungkinkan, sistem akan memberi peringatan.</span>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div>
                    {quiz && (
                      <Button type="button" variant="ghost" className="text-danger hover:bg-danger-soft/40" onClick={() => { setShowQuizSettings(false); setConfirmClear('quiz') }} disabled={loading !== null || clearing !== null}>
                        <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                        Hapus draf kuis
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="secondary" onClick={() => setShowQuizSettings(false)}>Tutup</Button>
                    <Button type="button" onClick={() => { void genQuiz(false) }} loading={loading === 'quiz'} disabled={loading !== null || !canUseText || quizTypes.length === 0}>{loading === 'quiz' ? 'Menyusun...' : (quiz ? 'Buat ulang kuis' : 'Buat kuis')}</Button>
                  </div>
                </div>
              </div>
            </Dialog>

            {loading === 'quiz' && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label={genProgress || 'Sedang menyusun soal kuis...'} />
                <p className="mt-2 text-xs text-muted">Soal dibuat berdasarkan materi ini. Untuk jumlah besar, sistem membuat bertahap agar stabil.</p>
              </div>
            )}

            {!quiz && loading !== 'quiz' && (
              <EmptyState
                title="Belum ada kuis"
                description="Pilih jumlah soal, tipe soal, dan mode jawaban di atas, lalu buat kuis untuk menguji pemahamanmu."
                action={
                  <Button
                    type="button"
                    onClick={() => { void genQuiz(false) }}
                    disabled={loading !== null || !canUseText}
                  >
                    Buat kuis
                  </Button>
                }
              />
            )}

            {quiz && (
              <div className="space-y-5 border-t border-border pt-5">
                {(() => {
                  const totalPoints = quiz.questions.reduce((sum, q) => sum + pointsOf(q), 0)
                  const answeredCount = quiz.questions.filter((_, idx) => answers[idx] !== undefined && answers[idx] !== '').length
                  const order = qOrder.length === quiz.questions.length ? qOrder : quiz.questions.map((_, i) => i)
                  const safePos = Math.min(Math.max(0, qIndex), order.length - 1)
                  return (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
                        <span>Total {quiz.questions.length} soal ? {totalPoints} poin ? Mode: {quizMode === 'langsung' ? 'langsung per soal' : 'kumpulkan di akhir'}</span>
                        <span>Terjawab: {answeredCount}/{quiz.questions.length} ? Ragu: {Object.values(flagged).filter(Boolean).length}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-alt/30 p-2">
                        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Kontrol:</span>
                        <Button type="button" variant="secondary" size="sm" className="border border-border bg-surface shadow-none" disabled={!!result || loading !== null} onClick={() => {
                          const arr = quiz.questions.map((_, i) => i)
                          for (let j = arr.length - 1; j > 0; j--) { const k = Math.floor(Math.random() * (j + 1)); [arr[j], arr[k]] = [arr[k], arr[j]] }
                          setQOrder(arr); setQIndex(0)
                        }}><RotateCw size={14} className="mr-1.5" aria-hidden="true" />Acak urutan</Button>
                        <Button type="button" variant="secondary" size="sm" className="border border-border bg-surface shadow-none" disabled={!!result || loading !== null} onClick={() => { setQOrder(quiz.questions.map((_, i) => i)); setQIndex(0) }}>Urutan awal</Button>
                        <Button type="button" variant="secondary" size="sm" className="border border-danger/30 bg-danger-soft/40 text-danger shadow-none hover:bg-danger-soft/70" disabled={loading !== null} onClick={() => { setAnswers({}); setResult(null); setGradedMap({}); setSimpleExp({}); setFlagged({}); setQIndex(0); setErr(''); setNotice('Jawaban direset.') }}>Reset jawaban</Button>
                      </div>
                      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                        {order.map((qi, posNum) => {
                          const isCurrent = posNum === safePos
                          const isAnswered = answers[qi] !== undefined && answers[qi] !== ''
                          const isFlagged = !!flagged[qi]
                          const per = quizMode === 'langsung' ? gradedMap[qi] : result?.per?.[qi]
                          const tone = per
                            ? (per.correct ? 'border-[var(--success)] bg-[var(--success)]/10 text-[var(--success)]' : 'border-[var(--danger)] bg-[var(--danger)]/10 text-[var(--danger)]')
                            : isAnswered ? 'border-accent/40 bg-accent-soft/40 text-accent' : 'border-border bg-surface-alt/40 text-muted'
                          return (
                            <button key={qi} type="button" onClick={() => setQIndex(posNum)}
                              className={`relative h-9 rounded-md border text-xs font-semibold transition-all duration-150 ${tone} ${isCurrent ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : 'hover:bg-surface-alt'}`}
                              aria-label={`Soal ${posNum + 1}${isFlagged ? ', ditandai ragu' : ''}${isAnswered ? ', sudah dijawab' : ''}`}
                              aria-current={isCurrent ? 'true' : undefined}
                            >
                              {posNum + 1}
                              {isFlagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[var(--warn)] ring-2 ring-surface" aria-hidden="true" />}
                            </button>
                          )
                        })}
                      </div>
                      <p className="text-[11px] text-muted">Gunakan nomor untuk lompat soal. Tandai ragu bila belum yakin, lalu cek sebelum kumpulkan.</p>
                    </div>
                  )
                })()}

                <div className="space-y-6">
                  {(() => {
                    const order = qOrder.length === quiz.questions.length ? qOrder : quiz.questions.map((_, idx) => idx)
                    const safePos = Math.min(Math.max(0, qIndex), order.length - 1)
                    const i = order[safePos] ?? 0
                    const q = quiz.questions[i]
                    const pos = safePos
                    if (!q) return null
                    const chosen = answers[i]
                    const per = quizMode === 'langsung' ? gradedMap[i] : result?.per?.[i]
                    const graded = !!per || (quizMode === 'akhir' && !!result)
                    const type = q.type === 'essay' || q.type === 'true_false' || q.type === 'short_answer' ? q.type : 'mc'
                    const pts = pointsOf(q)
                    const typeLabel = type === 'essay' ? 'Esai' : type === 'true_false' ? 'Benar / Salah' : type === 'short_answer' ? 'Isian singkat' : 'Pilihan ganda'

                    function gradeOne() {
                      if (type === 'essay') {
                        const ans = String(answers[i] ?? '').trim()
                        let earned = 0
                        if (ans.length >= 30) earned = pts
                        else if (ans.length >= 10) earned = Math.round(pts * 0.7)
                        else if (ans.length > 0) earned = Math.round(pts * 0.4)
                        const correct = earned >= Math.round(pts * 0.7)
                        setGradedMap((m) => ({ ...m, [i]: { type: 'essay', correct, earned, points: pts, userAnswer: ans, sampleAnswer: (q as any).sample_answer || '', explanation: q.explanation || '', topic: q.topic || '' } }))
                      } else if (type === 'short_answer') {
                        const ans = String(answers[i] ?? '').trim()
                        const correct = localCheckShortAnswer(ans, (q as any).sample_answer || '', (q as any).keywords)
                        setGradedMap((m) => ({ ...m, [i]: { type: 'short_answer', correct, earned: correct ? pts : 0, points: pts, userAnswer: ans, sampleAnswer: (q as any).sample_answer || '', keywords: (q as any).keywords || [], explanation: q.explanation || '', topic: q.topic || '' } }))
                      } else if (type === 'true_false') {
                        // handled by click
                      } else {
                        // handled by click
                      }
                    }

                    return (
                      <div key={`${quiz.id}-${i}-${pos}`} className="tm-q-enter space-y-3 pb-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted">
                            Nomor {pos + 1} dari {quiz.questions.length} ? {typeLabel} ? {pts} poin{flagged[i] ? ' ? ditandai ragu' : ''}
                          </span>
                          <div className="flex items-center gap-2">
                            {q.topic && <Badge tone="neutral">{q.topic}</Badge>}
                            <Button type="button" variant={flagged[i] ? 'secondary' : 'ghost'} size="sm" onClick={() => setFlagged((f) => ({ ...f, [i]: !f[i] }))}>
                              {flagged[i] ? 'Ditandai ragu' : 'Tandai ragu'}
                            </Button>
                          </div>
                        </div>

                        <p className="font-display text-lg font-semibold leading-snug text-ink">{q.question}</p>
                        {((q as any).image_url || (q as any).image_svg) && (
                          <figure className="space-y-2">
                            {(q as any).image_url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={(q as any).image_url} alt={(q as any).image_caption || 'Gambar soal dari materi'} className="max-h-[360px] w-auto max-w-full rounded-md border border-border bg-surface object-contain" loading="lazy" />
                            ) : (
                              <div className="max-w-full overflow-auto rounded-md border border-border bg-white p-2 dark:bg-surface" role="img" aria-label={(q as any).image_caption || 'Visual soal'} dangerouslySetInnerHTML={{ __html: (q as any).image_svg }} />
                            )}
                            {(q as any).image_caption && <figcaption className="text-xs text-muted">{(q as any).image_caption}</figcaption>}
                          </figure>
                        )}

                        {type === 'essay' ? (
                          <div className="space-y-2">
                            <textarea className="w-full min-h-[110px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60" placeholder="Tulis jawabanmu di sini..." value={typeof chosen === 'string' ? chosen : ''} onChange={(e) => { if (result) return; setAnswers((a) => ({ ...a, [i]: e.target.value })); if (quizMode === 'langsung') setGradedMap((m) => { const c = { ...m }; delete c[i]; return c }) }} disabled={!!result} />
                            {!graded && <p className="text-xs text-muted">Jawab singkat tapi jelas sesuai materi.</p>}
                            {quizMode === 'langsung' && !per && <Button type="button" variant="secondary" size="sm" onClick={gradeOne} disabled={!String(answers[i] || '').trim()}>Cek jawaban</Button>}
                          </div>
                        ) : type === 'true_false' ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {[{ value: true, label: 'Benar', key: 'B' }, { value: false, label: 'Salah', key: 'S' }].map(({ value: v, label, key }) => {
                              const isGraded = !!per || (quizMode === 'akhir' && !!result)
                              const showAsChosen = chosen === v
                              const isRight = isGraded && v === !!(q as any).answer
                              const isWrong = isGraded && showAsChosen && v !== !!(q as any).answer
                              return (
                                <button key={label} type="button" disabled={!!result} onClick={() => { if (result) return; setAnswers((a) => ({ ...a, [i]: v })); if (quizMode === 'langsung') { const correct = v === !!(q as any).answer; setGradedMap((m) => ({ ...m, [i]: { type: 'true_false', correct, earned: correct ? pts : 0, points: pts, userAnswer: v, answer: !!(q as any).answer, explanation: q.explanation || '', topic: q.topic || '' } })) } }} className={`tm-opt flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm ${isRight ? 'border-[var(--success)] bg-[var(--success)]/10 text-ink' : isWrong ? 'border-[var(--danger)] bg-[var(--danger)]/10 text-ink' : showAsChosen ? 'border-accent bg-accent-soft text-ink' : 'border-border bg-surface text-ink hover:bg-surface-alt'}`}>
                                  <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold ${showAsChosen || isRight ? 'bg-accent text-white' : 'bg-surface-alt text-muted'}`}>{key}</span>
                                  <span className="flex-1 font-medium">{label}</span>
                                  {isRight && <span className="text-xs font-semibold text-[var(--success)]">Benar</span>}
                                  {isWrong && <span className="text-xs font-semibold text-[var(--danger)]">Pilihanmu</span>}
                                </button>
                              )
                            })}
                          </div>
                        ) : type === 'short_answer' ? (
                          <div className="space-y-2">
                            <input className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60" type="text" placeholder="Tulis jawaban singkat..." value={typeof chosen === 'string' ? chosen : ''} onChange={(e) => { if (result) return; setAnswers((a) => ({ ...a, [i]: e.target.value })); if (quizMode === 'langsung') setGradedMap((m) => { const c = { ...m }; delete c[i]; return c }) }} disabled={!!result} />
                            {!graded && <p className="text-xs text-muted">Jawab dengan satu istilah atau frasa singkat.</p>}
                            {quizMode === 'langsung' && !per && <Button type="button" variant="secondary" size="sm" onClick={gradeOne} disabled={!String(answers[i] || '').trim()}>Cek jawaban</Button>}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {((q as any).options || []).map((opt: string, oi: number) => {
                              const isGraded = !!per || (quizMode === 'akhir' && !!result)
                              const showAsChosen = Number(chosen) === oi
                              const isRight = isGraded && oi === Number((q as any).answer_index)
                              const isWrong = isGraded && showAsChosen && oi !== Number((q as any).answer_index)
                              const letter = String.fromCharCode(65 + oi)
                              return (
                                <button key={oi} type="button" disabled={!!result} onClick={() => { if (result) return; setAnswers((a) => ({ ...a, [i]: oi })); if (quizMode === 'langsung') { const correct = oi === Number((q as any).answer_index); setGradedMap((m) => ({ ...m, [i]: { type: 'mc', correct, earned: correct ? pts : 0, points: pts, explanation: q.explanation || '', topic: q.topic || '' } })) } }} className={`tm-opt flex w-full items-start gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm ${isRight ? 'border-[var(--success)] bg-[var(--success)]/10 text-ink' : isWrong ? 'border-[var(--danger)] bg-[var(--danger)]/10 text-ink' : showAsChosen ? 'border-accent bg-accent-soft text-ink' : 'border-border bg-surface text-ink hover:bg-surface-alt'}`}>
                                  <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold ${showAsChosen || isRight ? 'bg-accent text-white' : 'bg-surface-alt text-muted'}`}>{letter}</span>
                                  <span className="flex-1 pt-0.5">{opt}</span>
                                  {isRight && <span className="pt-0.5 text-xs font-semibold text-[var(--success)]">Benar</span>}
                                  {isWrong && <span className="pt-0.5 text-xs font-semibold text-[var(--danger)]">Pilihanmu</span>}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {per && (
                          <div className={`tm-explain-enter rounded-md border px-3.5 py-3 text-sm ${per.correct ? 'border-[var(--success)]/30 bg-[var(--success)]/5' : 'border-[var(--danger)]/30 bg-[var(--danger)]/5'}`}>
                            <p className="flex items-start gap-2 font-semibold text-ink">
                              {per.correct ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden="true" /> : <AlertCircle size={16} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />}
                              <span>{per.correct ? 'Benar!' : 'Belum tepat.'} <span className="font-normal text-muted">({per.earned ?? (per.correct ? pts : 0)}/{per.points ?? pts} poin)</span></span>
                            </p>
                            {q.explanation && <p className="mt-2 pl-6 text-muted"><span className="font-medium text-ink">Penjelasan: </span>{q.explanation}</p>}
                            {per.sampleAnswer && <p className="mt-2 pl-6 text-muted"><span className="font-medium text-ink">Contoh jawaban: </span>{per.sampleAnswer}</p>}
                            <div className="mt-3 pl-6">
                              {!simpleExp[i] ? (
                                <Button type="button" variant="ghost" size="sm" className="h-8 px-0 text-accent hover:bg-transparent hover:underline" onClick={() => explainSimpler(i)} loading={simpleLoading === i}>Jelaskan dengan bahasa lebih sederhana</Button>
                              ) : (
                                <p className="text-muted"><span className="font-medium text-ink">Penjelasan sederhana: </span>{simpleExp[i]}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })()}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setQIndex((p) => Math.max(0, p - 1))} disabled={qIndex <= 0}>
                    <ChevronLeft size={14} strokeWidth={1.8} aria-hidden="true" /> Sebelumnya
                  </Button>
                  <span className="text-xs text-muted">{Math.min(qIndex + 1, (qOrder.length || quiz.questions.length))} / {qOrder.length || quiz.questions.length}</span>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setQIndex((p) => Math.min((qOrder.length || quiz.questions.length) - 1, p + 1))} disabled={qIndex >= (qOrder.length || quiz.questions.length) - 1}>
                    Berikutnya <ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" />
                  </Button>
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
                          onClick={() => { void genQuiz(false) }}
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
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowFlashSettings(true)} disabled={loading !== null}>
                  <PenLine size={14} strokeWidth={1.8} aria-hidden="true" />
                  Pengaturan
                </Button>
                <Button type="button" size="sm" onClick={() => { void genCards(false) }} loading={loading === 'flashcards'} disabled={loading !== null || !canUseText}>
                  {loading === 'flashcards' ? 'Menyusun flashcard...' : cards?.length ? 'Buat ulang' : 'Buat flashcard'}
                </Button>
                {cards?.length ? (
                  <Button type="button" variant="secondary" size="sm" onClick={() => { void genCards(true) }} disabled={loading !== null || !canUseText}>
                    Tambah kartu
                  </Button>
                ) : null}
              </div>
            </div>

            <Dialog open={showFlashSettings} onClose={() => setShowFlashSettings(false)} title="Pengaturan Flashcard" description="Pilih jumlah, jenis kartu (bisa lebih dari satu), dan instruksi. Tanpa batas jumlah ? kalau AI kepotong, kamu bisa klik Tambah kartu.">
              <div className="space-y-5">
                <label className="flex min-w-0 flex-col gap-1.5 text-sm">
                  <span className="font-medium leading-5 text-ink">Jumlah kartu <span className="font-normal text-muted">(bebas)</span></span>
                  <input className="h-10 w-full max-w-xs rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" type="number" min={1} value={cardCount} onChange={(e) => setCardCount(Math.max(1, Number(e.target.value) || 1))} />
                  <span className="text-xs leading-5 text-muted">Tanpa batas keras. Kalau materi pendek & jumlah besar, hasil bisa berulang (sistem akan memberi peringatan).</span>
                </label>
                <div className="space-y-2 text-sm">
                  <span className="font-medium text-ink">Jenis kartu (centang satu atau lebih)</span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ['istilah','Istilah & definisi'],['tanya_jawab','Tanya - jawab'],['konsep_contoh','Konsep & contoh'],['rumus_fakta','Rumus/Fakta kunci']
                    ].map(([val,label]) => {
                      const active = cardStyles.includes(val)
                      return (
                        <label key={val} className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${active ? 'border-accent/50 bg-accent-soft/30 text-ink' : 'border-border bg-surface text-muted hover:bg-surface-alt'}`}>
                          <input type="checkbox" checked={active} onChange={(e)=> setCardStyles((prev)=> e.target.checked ? Array.from(new Set([...prev,val])) : prev.filter(x=>x!==val))} />
                          <span>{label}</span>
                        </label>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted">Kalau lebih dari satu dicentang, jenis kartu akan dicampur.</p>
                </div>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-ink">Instruksi flashcard (opsional)</span>
                  <textarea className="min-h-[90px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Contoh: fokus istilah penting, rumus, dan contoh penerapan. Sertakan visual/diagram sederhana jika membantu." value={cardInstruction} onChange={(e) => setCardInstruction(e.target.value)} />
                  <span className="text-xs text-muted">Bisa minta visual/diagram. AI akan coba membuat visual SVG sederhana yang relevan (best-effort) dan memberi peringatan kalau tidak bisa.</span>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div>
                    {cards?.length ? (
                      <Button type="button" variant="ghost" className="text-danger hover:bg-danger-soft/40" onClick={() => { setShowFlashSettings(false); setConfirmClear('flashcards') }} disabled={loading !== null || clearing !== null}>
                        <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                        Hapus flashcard
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="secondary" onClick={() => setShowFlashSettings(false)}>Tutup</Button>
                    <Button type="button" onClick={() => { void genCards(false) }} loading={loading === 'flashcards'} disabled={loading !== null || !canUseText || cardStyles.length === 0}>{loading === 'flashcards' ? 'Menyusun...' : (cards?.length ? 'Buat ulang flashcard' : 'Buat flashcard')}</Button>
                  </div>
                </div>
              </div>
            </Dialog>

            {loading === 'flashcards' && (
              <div className="rounded-lg border border-border bg-surface-alt/50 p-4">
                <Progress indeterminate label={genProgress || 'Sedang menyusun flashcard...'} />
                <p className="mt-2 text-xs text-muted">Untuk jumlah besar, sistem membuat kartu bertahap agar stabil.</p>
              </div>
            )}

            {!cards && loading !== 'flashcards' && (
              <EmptyState
                title="Belum ada flashcard"
                description="Pilih jenis kartu dan jumlah kartu di atas, lalu buat flashcard untuk menghafal istilah penting."
                action={
                  <Button
                    type="button"
                    onClick={() => { void genCards(false) }}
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
                        {(cardStyles.includes('tanya_jawab') && !cardStyles.includes('istilah')) ? 'Pertanyaan' : 'Istilah / Konsep'}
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
            <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Tanya Tutor</h2>
                <p className="text-sm text-muted">
                  Tanya jawab berdasarkan isi materi. Jika di luar materi, tutor akan memberi tahu.
                </p>
              </div>
              {messages.length > 0 && (
                <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmClear('chat')} disabled={loading !== null || clearing !== null}>
                  <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                  Bersihkan chat
                </Button>
              )}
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
