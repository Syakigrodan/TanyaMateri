'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type Material = { id: string; title: string; fileName: string | null; fileType: string | null; extractedText: string; createdAt: string }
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
type Attempt = { id: string; score: number; total: number; weak_topics: any; created_at: string; answers: any }

const tabs = [
  { key: 'ringkasan', label: 'Ringkasan', hint: 'Pahami inti materi' },
  { key: 'kuis', label: 'Kuis', hint: 'Uji pemahaman' },
  { key: 'flashcard', label: 'Flashcard', hint: 'Hafalkan istilah' },
  { key: 'tutor', label: 'Tanya Tutor', hint: 'Tanya bagian sulit' },
] as const
type TabKey = typeof tabs[number]['key']

function fmtDate(s: string) {
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(d)
  } catch {
    return ''
  }
}

function pointsOf(q: QuizQ) {
  return Number(q.points) > 0 ? Number(q.points) : (q.type === 'essay' ? 20 : 10)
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
    .flatMap(k => k.split(' '))
    .filter(k => k.length > 2)
  const answerTokens = answerNorm.split(' ').filter(Boolean)
  const hits = tokens.filter(k => answerTokens.includes(k)).length
  const keywordRatio = tokens.length ? hits / tokens.length : 0
  const sampleTokens = sampleNorm.split(' ').filter(t => t.length > 2)
  const sharedMeaningful = sampleTokens.filter(t => answerTokens.includes(t)).length
  return keywordRatio >= 0.3 || sharedMeaningful >= 3
}

export function MaterialWorkspace({ material, initialSummary, initialQuiz, initialFlashcards, initialMessages, initialAttempts, initialTab }: {
  material: Material
  initialSummary: Summary
  initialQuiz: Quiz
  initialFlashcards: Flashcard[] | null
  initialMessages: Msg[]
  initialAttempts: Attempt[]
  initialTab?: TabKey
}) {
  const router = useRouter()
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
  const [summaryDepth, setSummaryDepth] = useState<'singkat'|'sedang'|'lengkap'>('sedang')
  const [summaryFormat, setSummaryFormat] = useState<'paragraf_poin'|'poin'|'peta_konsep'>('paragraf_poin')
  const [quizCount, setQuizCount] = useState<number>(5)
  const [quizType, setQuizType] = useState<'campuran'|'mc'|'essay'|'true_false'|'short_answer'>('campuran')
  const [quizMode, setQuizMode] = useState<'langsung'|'akhir'>('langsung')
  const [cardCount, setCardCount] = useState<number>(10)
  const [cardStyle, setCardStyle] = useState<'istilah'|'tanya_jawab'|'campuran'>('istilah')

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
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data?.error || 'Terjadi kesalahan.')
    return data
  }

  async function genSummary() {
    setErr(''); setNotice(''); setLoading('summary')
    try {
      const data = await postJson(`/api/materials/${material.id}/summary`)
      setSummary(data.summary)
      setNotice(`Ringkasan dibuat (${data.provider || 'AI'}).`)
    } catch (e: any) { setErr(e.message) } finally { setLoading(null) }
  }

  async function genQuiz() {
    setErr(''); setNotice(''); setLoading('quiz')
    try {
      const data = await postJson(`/api/materials/${material.id}/quiz`, { count: quizCount, type: quizType })
      setQuiz({ id: data.quizId, questions: data.questions })
      setAnswers({}); setResult(null); setSimpleExp({}); setGradedMap({})
      setNotice(`Kuis dibuat (${data.provider || 'AI'}).`)
    } catch (e: any) { setErr(e.message) } finally { setLoading(null) }
  }

  async function genCards() {
    setErr(''); setNotice(''); setLoading('flashcards')
    try {
      const data = await postJson(`/api/materials/${material.id}/flashcards`)
      setCards(data.cards)
      setCardIdx(0); setFlipped(false)
      setNotice(`Flashcard dibuat (${data.provider || 'AI'}).`)
    } catch (e: any) { setErr(e.message) } finally { setLoading(null) }
  }

  async function submitQuiz() {
    if (!quiz) return
    // Note: boolean `false` is a valid true/false answer, so only undefined/empty string count as unanswered.
    const unanswered = quiz.questions.findIndex((_, i) => answers[i] === undefined || answers[i] === '')
    if (unanswered !== -1) { setErr(`Jawab dulu soal nomor ${unanswered + 1}.`); return }
    setErr(''); setLoading('attempt')
    try {
      const data = await postJson(`/api/materials/${material.id}/attempt`, { quizId: quiz.id, answers })
      setResult(data.result)
      const gm: Record<number, any> = {}
      ;(data.result?.per || []).forEach((pRes: any, i: number) => { gm[i] = pRes })
      setGradedMap(gm)
      setAttempts(prev => [data.attempt, ...prev].slice(0, 5))
      setNotice('Kuis dinilai. Lihat penjelasan di bawah.')
    } catch (e: any) { setErr(e.message) } finally { setLoading(null) }
  }

  async function explainSimpler(i: number) {
    if (!quiz) return
    const q = quiz.questions[i]
    setSimpleLoading(i)
    try {
      const qt = q.type === 'essay' || q.type === 'true_false' || q.type === 'short_answer' ? q.type : 'mc'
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
      setSimpleExp(prev => ({ ...prev, [i]: data.explanation }))
    } catch (e: any) { setErr(e.message) } finally { setSimpleLoading(null) }
  }

  async function sendChat() {
    const msg = draft.trim()
    if (!msg || loading === 'chat') return
    setErr(''); setDraft('')
    const nextMsgs = [...messages, { role: 'user' as const, content: msg }]
    setMessages(nextMsgs)
    setLoading('chat')
    try {
      const data = await postJson(`/api/materials/${material.id}/chat`, { message: msg })
      setMessages(m => [...m, { role: 'assistant', content: data.reply }])
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    } catch (e: any) {
      setErr(e.message)
    } finally { setLoading(null) }
  }

  async function deleteMaterial() {
    if (!confirm(`Hapus materi "${material.title}"? Ringkasan, kuis, flashcard, chat, dan progres terkait juga akan dihapus.`)) return
    setErr(''); setNotice(''); setDeleting(true)
    try {
      const res = await fetch(`/api/materials/${material.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Gagal menghapus materi.')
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
    <div>
      <div className="toprow" style={{ marginBottom: 8, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="pill">{(material.fileType || 'materi').toUpperCase()}</span>
            {materialDate && <span className="badge">Ditambahkan {materialDate}</span>}
            {material.fileName && <span className="badge">{material.fileName}</span>}
            <span
              className="badge"
              style={canUseText ? { background: 'var(--tel)', color: '#1F6F64' } : { background: '#FFF7E6', color: '#8A5A00' }}
            >
              {canUseText ? `Teks siap · ${textLength.toLocaleString('id-ID')} karakter` : 'Teks belum cukup'}
            </span>
          </div>
          <h1 style={{ fontSize: 30 }}>{material.title}</h1>
          <p className="sub">
            {canUseText
              ? 'Pilih langkah belajar di bawah. Semua jawaban AI dibatasi pada materi ini.'
              : 'Materi ini belum punya cukup teks untuk diproses AI. Ringkasan, kuis, dan flashcard belum bisa dibuat.'}
          </p>
        </div>
        <button className="cb sm w" type="button" onClick={deleteMaterial} disabled={deleting || loading !== null} style={{ marginTop: 0, color: '#B23B34' }}>
          {deleting ? 'Menghapus...' : 'Hapus materi'}
        </button>
      </div>

      {!canUseText && (
        <div className="warn" style={{ marginBottom: 12 }}>
          <b>Teks materi terlalu pendek.</b> Ringkasan, kuis, dan flashcard butuh teks minimal 30 karakter. Coba unggah ulang file yang berisi teks, atau tempel catatanmu saat mengunggah materi baru.
        </div>
      )}
      {err && <div className="err on" style={{ marginBottom: 12 }}>{err}</div>}
      {notice && <div className="okmsg on" style={{ marginBottom: 12 }}>{notice}</div>}

      <div style={{ margin: '6px 0 18px' }}>
        <p className="small" style={{ fontWeight: 700, marginBottom: 8 }}>Langkah belajar</p>
        <div role="group" aria-label="Langkah belajar" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          {tabs.map((t, idx) => {
            const on = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={on}
                onClick={() => { setTab(t.key); setErr(''); setNotice('') }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  textAlign: 'left',
                  border: 0,
                  cursor: 'pointer',
                  borderRadius: 16,
                  padding: '10px 12px',
                  minHeight: 58,
                  background: on ? 'var(--pul)' : '#fff',
                  boxShadow: on ? '0 0 0 2.5px var(--pu)' : '0 3px 8px rgba(110,80,60,.1)',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    marginTop: 2,
                    background: on ? 'var(--pu)' : 'var(--pn2)',
                    color: on ? '#fff' : 'var(--mu)',
                  }}
                >
                  {idx + 1}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--tx)' }}>{t.label}</span>
                  <span style={{ display: 'block', fontSize: 12, lineHeight: 1.35, marginTop: 2, color: on ? '#4B3C86' : 'var(--mu)' }}>{t.hint}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {tab === 'ringkasan' && (
        <div className="card white">
          <div className="toprow" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Ringkasan</h2>
              <p className="muted">Atur tingkat detail ringkasan sesuai kebutuhanmu.</p>
            </div>
            <button className="cb sm" onClick={genSummary} disabled={loading !== null || !canUseText}>
              {loading === 'summary' ? 'Membuat...' : (summary ? 'Buat ulang ringkasan' : 'Buat ringkasan')}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 }}>
            <label className="f" style={{ marginTop: 0 }}><span>Tingkat detail</span>
              <select className="in" value={summaryDepth} onChange={e => setSummaryDepth(e.target.value as any)}>
                <option value="singkat">Singkat</option>
                <option value="sedang">Sedang</option>
                <option value="lengkap">Lengkap</option>
              </select>
            </label>
            <label className="f" style={{ marginTop: 0 }}><span>Format</span>
              <select className="in" value={summaryFormat} onChange={e => setSummaryFormat(e.target.value as any)}>
                <option value="paragraf_poin">Paragraf + poin</option>
                <option value="poin">Poin utama</option>
                <option value="peta_konsep">Peta konsep (teks)</option>
              </select>
            </label>
          </div>

          {loading === 'summary' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang merangkum materi...</p>}
          {!summary && !loading && (
            <div className="empty">
              <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Belum ada ringkasan</p>
              <p style={{ marginTop: 6 }}>Atur <b>Tingkat detail</b> dan <b>Format</b> di atas, lalu buat ringkasan untuk melihat inti materi.</p>
              <button className="cb" type="button" onClick={genSummary} disabled={loading !== null || !canUseText} style={{ marginTop: 14 }}>
                Buat ringkasan
              </button>
              {!canUseText && <p className="small" style={{ marginTop: 8 }}>Perlu teks materi yang cukup sebelum ringkasan bisa dibuat.</p>}
            </div>
          )}
          {summary && (
            <div>
              <div className="bx">
                <b>Ringkasan</b>
                <p style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{summary.ringkasan}</p>
              </div>
              {summary.poin_utama?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h3 style={{ fontSize: 18, marginBottom: 8 }}>Poin utama</h3>
                  <ul style={{ paddingLeft: 18, color: '#5F564F', lineHeight: 1.9 }}>
                    {summary.poin_utama.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              )}
              {summary.topik && summary.topik.length > 0 && (
                <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {summary.topik.map((t, i) => <span key={i} className="badge">{t}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'kuis' && (
        <div className="card white">
          <div className="toprow" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Kuis</h2>
              <p className="muted">Atur kuis sebelum mulai: jumlah soal, tipe soal, dan mode jawaban.</p>
            </div>
            <button className="cb sm" onClick={genQuiz} disabled={loading !== null || !canUseText}>
              {loading === 'quiz' ? 'Membuat...' : (quiz ? 'Buat kuis baru' : 'Buat kuis')}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 14 }}>
            <label className="f" style={{ marginTop: 0 }}><span>Jumlah soal</span>
              <input className="in" type="number" min={3} max={30} value={quizCount} onChange={e => setQuizCount(Math.max(3, Math.min(30, Number(e.target.value) || 5)))} />
            </label>
            <label className="f" style={{ marginTop: 0 }}><span>Tipe soal</span>
              <select className="in" value={quizType} onChange={e => setQuizType(e.target.value as any)}>
                <option value="campuran">Campuran (PG + esai + variasi)</option>
                <option value="mc">Pilihan ganda saja</option>
                <option value="essay">Esai saja</option>
                <option value="true_false">Benar / Salah saja</option>
                <option value="short_answer">Isian singkat saja</option>
              </select>
            </label>
            <label className="f" style={{ marginTop: 0 }}><span>Mode jawaban</span>
              <select className="in" value={quizMode} onChange={e => { setQuizMode(e.target.value as any); setGradedMap({}); setResult(null); }}>
                <option value="langsung">Langsung per soal</option>
                <option value="akhir">Kumpulkan di akhir</option>
              </select>
            </label>
          </div>

          <p className="small" style={{ marginTop: -4, marginBottom: 14 }}>Soal dibuat dari materi ini. Mode langsung memberi umpan balik per soal; nilai akhir tetap dihitung saat kuis diselesaikan.</p>

          {loading === 'quiz' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang membuat soal...</p>}
          {!quiz && !loading && (
            <div className="empty">
              <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Belum ada kuis</p>
              <p style={{ marginTop: 6 }}>Pilih <b>Jumlah soal</b>, <b>Tipe soal</b>, dan <b>Mode jawaban</b> di atas, lalu buat kuis untuk menguji pemahamanmu.</p>
              <button className="cb" type="button" onClick={genQuiz} disabled={loading !== null || !canUseText} style={{ marginTop: 14 }}>
                Buat kuis
              </button>
              {!canUseText && <p className="small" style={{ marginTop: 8 }}>Perlu teks materi yang cukup sebelum kuis bisa dibuat.</p>}
            </div>
          )}

          {quiz && (
            <div style={{ marginTop: 10 }}>
              {(() => {
                const totalPoints = quiz.questions.reduce((s, q) => s + pointsOf(q), 0)
                return <div className="small" style={{ marginBottom: 12 }}>Total {quiz.questions.length} soal • {totalPoints} poin • Mode: {quizMode === 'langsung' ? 'langsung per soal' : 'kumpulkan di akhir'}</div>
              })()}
              {quiz.questions.map((q, i) => {
                const chosen = answers[i]
                const per = (quizMode === 'langsung' ? gradedMap[i] : result?.per?.[i])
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
                    setGradedMap(m => ({ ...m, [i]: { type:'essay', correct, earned, points: pts, userAnswer: ans, sampleAnswer: q.sample_answer || '', explanation: q.explanation || '', topic: q.topic || '' } }))
                  } else if (type === 'short_answer') {
                    const ans = String(answers[i] ?? '').trim()
                    const correct = localCheckShortAnswer(ans, q.sample_answer || '', q.keywords)
                    setGradedMap(m => ({ ...m, [i]: { type:'short_answer', correct, earned: correct ? pts : 0, points: pts, userAnswer: ans, sampleAnswer: q.sample_answer || '', keywords: q.keywords || [], explanation: q.explanation || '', topic: q.topic || '' } }))
                  } else {
                    const correct = Number(answers[i]) === Number(q.answer_index)
                    setGradedMap(m => ({ ...m, [i]: { type:'mc', correct, earned: correct ? pts : 0, points: pts, explanation: q.explanation || '', topic: q.topic || '' } }))
                  }
                }

                return (
                  <div key={i} style={{ marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid #EFE6DE' }}>
                    <div className="qn">
                      <span>Soal {i + 1} dari {quiz.questions.length} • {typeLabel} • {pts} poin</span>
                      {q.topic && <span className="badge">{q.topic}</span>}
                    </div>
                    <div className="q" style={{ fontSize: 18, margin: '10px 0 12px' }}>{q.question}</div>

                    {type === 'essay' ? (
                      <div>
                        <textarea
                          className="in"
                          style={{ minHeight: 110 }}
                          placeholder="Tulis jawabanmu di sini..."
                          value={typeof chosen === 'string' ? chosen : ''}
                          onChange={(e) => { if (result) return; setAnswers(a => ({ ...a, [i]: e.target.value })); if(quizMode==='langsung') setGradedMap(m=>{ const c={...m}; delete c[i]; return c; }); }}
                          disabled={!!result}
                        />
                        {!graded && <p className="small" style={{ marginTop: 6 }}>Jawab singkat tapi jelas sesuai materi.</p>}
                        {quizMode === 'langsung' && !per && (
                          <button className="cb sm w" type="button" style={{ marginTop: 8 }} onClick={gradeOne} disabled={!String(answers[i]||'').trim()}>Cek jawaban</button>
                        )}
                      </div>
                    ) : type === 'true_false' ? (
                      <div>
                        {[{ value: true, label: 'Benar', key: 'B' }, { value: false, label: 'Salah', key: 'S' }].map(({ value: v, label, key }) => {
                          let cls = 'op'
                          const isGraded = !!per || (quizMode==='akhir' && !!result)
                          const showAsChosen = chosen === v
                          if (isGraded) {
                            if (v === !!q.answer) cls += ' ok'
                            else if (showAsChosen) cls += ' bad'
                          } else if (showAsChosen) cls += ' sel'
                          return (
                            <button key={label} type="button" className={cls} disabled={!!result} onClick={() => {
                              if (result) return
                              setAnswers(a => ({ ...a, [i]: v }))
                              if (quizMode === 'langsung') {
                                const correct = v === !!q.answer
                                setGradedMap(m => ({ ...m, [i]: { type:'true_false', correct, earned: correct ? pts : 0, points: pts, userAnswer: v, answer: !!q.answer, explanation: q.explanation || '', topic: q.topic || '' } }))
                              }
                            }}>
                              <span className="k">{key}</span>
                              <span>{label}</span>
                              {isGraded && v === !!q.answer && <em style={{ color: '#1F6F64' }}>✓ Jawaban benar</em>}
                              {isGraded && showAsChosen && v !== !!q.answer && <em style={{ color: '#B23B34' }}>Pilihanmu</em>}
                            </button>
                          )
                        })}
                      </div>
                    ) : type === 'short_answer' ? (
                      <div>
                        <input
                          className="in"
                          type="text"
                          placeholder="Tulis jawaban singkat..."
                          value={typeof chosen === 'string' ? chosen : ''}
                          onChange={(e) => { if (result) return; setAnswers(a => ({ ...a, [i]: e.target.value })); if(quizMode==='langsung') setGradedMap(m=>{ const c={...m}; delete c[i]; return c; }); }}
                          disabled={!!result}
                        />
                        {!graded && <p className="small" style={{ marginTop: 6 }}>Jawab dengan satu istilah atau frasa singkat.</p>}
                        {quizMode === 'langsung' && !per && (
                          <button className="cb sm w" type="button" style={{ marginTop: 8 }} onClick={gradeOne} disabled={!String(answers[i]||'').trim()}>Cek jawaban</button>
                        )}
                      </div>
                    ) : (
                      <div>
                        {(q.options || []).map((opt, oi) => {
                          let cls = 'op'
                          const isGraded = !!per || (quizMode==='akhir' && !!result)
                          const showAsChosen = oi === chosen
                          if (isGraded) {
                            if (oi === q.answer_index) cls += ' ok'
                            else if (showAsChosen) cls += ' bad'
                          } else if (showAsChosen) cls += ' sel'
                          return (
                            <button key={oi} type="button" className={cls} disabled={!!result} onClick={() => {
                              if (result) return
                              setAnswers(a => ({ ...a, [i]: oi }))
                              if (quizMode === 'langsung') {
                                const correct = oi === Number(q.answer_index)
                                setGradedMap(m => ({ ...m, [i]: { type:'mc', correct, earned: correct ? pts : 0, points: pts, explanation: q.explanation || '', topic: q.topic || '' } }))
                              }
                            }}>
                              <span className="k">{String.fromCharCode(65 + oi)}</span>
                              <span>{opt}</span>
                              {isGraded && oi === q.answer_index && <em style={{ color: '#1F6F64' }}>✓ Jawaban benar</em>}
                              {isGraded && showAsChosen && oi !== q.answer_index && <em style={{ color: '#B23B34' }}>Pilihanmu</em>}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {(per || (quizMode==='akhir' && result?.per?.[i])) && (() => {
                      const pRes = per || result?.per?.[i]
                      if (!pRes) return null
                      const pType = pRes.type === 'essay' || pRes.type === 'true_false' || pRes.type === 'short_answer' ? pRes.type : 'mc'
                      const chosenBool = typeof pRes.userAnswer === 'boolean' ? pRes.userAnswer : typeof chosen === 'boolean' ? chosen : null
                      return (
                        <div className="ex on" style={{ marginTop: 10 }}>
                          <div className="h">
                            <div className="c">{pRes.correct ? '✓' : '!'}</div>
                            <h3>{pRes.correct ? 'Benar / Bagus' : 'Perlu diperbaiki'}</h3>
                            <span className="badge" style={{ marginLeft: 'auto' }}>{Number(pRes.earned || 0)}/{Number(pRes.points || pts)} poin</span>
                          </div>
                          {pType === 'essay' || pType === 'short_answer' ? (
                            <div>
                              {pRes.userAnswer ? <p style={{ marginTop: 6 }}><b>Jawabanmu:</b> {pRes.userAnswer}</p> : <p style={{ marginTop: 6 }}><b>Jawabanmu:</b> (kosong)</p>}
                              {(pRes.sampleAnswer || q.sample_answer) && <p style={{ marginTop: 8 }}><b>Contoh jawaban:</b> {pRes.sampleAnswer || q.sample_answer}</p>}
                              {(q.explanation) && <p style={{ marginTop: 8 }}><b>Catatan:</b> {q.explanation}</p>}
                            </div>
                          ) : pType === 'true_false' ? (
                            <div>
                              <p style={{ marginTop: 6 }}><b>Jawaban benar:</b> {(typeof pRes.answer === 'boolean' ? pRes.answer : !!q.answer) ? 'Benar' : 'Salah'}</p>
                              <p style={{ marginTop: 6 }}><b>Jawabanmu:</b> {chosenBool === null ? '(kosong)' : chosenBool ? 'Benar' : 'Salah'}</p>
                              {(q.explanation) && <p style={{ marginTop: 8 }}><b>Catatan:</b> {q.explanation}</p>}
                            </div>
                          ) : (
                            <p>{q.explanation}</p>
                          )}
                          {!pRes.correct && (
                            <div style={{ marginTop: 12 }}>
                              <button className="cb sm w" type="button" onClick={() => explainSimpler(i)} disabled={simpleLoading === i}>
                                {simpleLoading === i ? 'Menjelaskan...' : 'Jelaskan lebih sederhana'}
                              </button>
                              {simpleExp[i] && (
                                <div className="bx" style={{ marginTop: 10 }}>
                                  <b>Penjelasan lebih sederhana</b>
                                  <p style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{simpleExp[i]}</p>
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

              {!result ? (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button className="cb" onClick={submitQuiz} disabled={loading === 'attempt'}>{loading === 'attempt' ? 'Menyimpan nilai...' : 'Selesaikan & simpan nilai'}</button>
                  <span className="small">{quizMode === 'langsung' ? 'Cek cepat di tiap soal bersifat sementara. Nilai akhir yang tersimpan ke progres dihitung saat kamu menekan tombol ini.' : 'Jawaban diperiksa otomatis dan nilai akan disimpan ke progres.'}</span>
                </div>
              ) : (
                <div className="ov">
                  <div className="pie" style={{ background: `conic-gradient(var(--te) ${Math.round((result.score / Math.max(1,result.total)) * 100)}%, #fff 0)` }}>
                    <span>{Math.round((result.score / Math.max(1,result.total)) * 100)}</span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 22 }}>Nilai kuis</h3>
                    <p className="muted">Nilai kamu <b>{result.score}</b> dari <b>{result.total}</b> poin ({Math.round((result.score / Math.max(1,result.total)) * 100)}%). {result.score === result.total ? 'Mantap, semua jawaban bagus!' : 'Lihat pembahasan di tiap soal, lalu ulangi topik yang masih lemah.'}</p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <button className="cb sm" onClick={() => { setAnswers({}); setResult(null); setSimpleExp({}); setGradedMap({}); }}>Ulangi kuis ini</button>
                      <button className="cb sm w" onClick={genQuiz} disabled={loading !== null}>Buat kuis baru</button>
                    </div>
                  </div>
                </div>
              )}

              {weakTopics.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontWeight: 700, marginBottom: 8 }}>Topik yang perlu diulang (dari riwayat):</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {weakTopics.map((t, i) => <span key={i} className="pill co">{t}</span>)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'flashcard' && (
        <div className="card white">
          <div className="toprow" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Flashcard</h2>
              <p className="muted">Kartu belajar dari materi. Default: istilah → definisi.</p>
            </div>
            <button className="cb sm" onClick={genCards} disabled={loading !== null || !canUseText}>
              {loading === 'flashcards' ? 'Membuat...' : (cards ? 'Buat ulang flashcard' : 'Buat flashcard')}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 14 }}>
            <label className="f" style={{ marginTop: 0 }}><span>Jenis kartu</span>
              <select className="in" value={cardStyle} onChange={e => setCardStyle(e.target.value as any)}>
                <option value="istilah">Istilah → definisi</option>
                <option value="tanya_jawab">Tanya → jawab</option>
                <option value="campuran">Campuran</option>
              </select>
            </label>
            <label className="f" style={{ marginTop: 0 }}><span>Jumlah kartu</span>
              <input className="in" type="number" min={4} max={30} value={cardCount} onChange={e => setCardCount(Math.max(4, Math.min(30, Number(e.target.value) || 10)))} />
            </label>
          </div>

          {loading === 'flashcards' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang membuat flashcard...</p>}
          {!cards && !loading && (
            <div className="empty">
              <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--tx)' }}>Belum ada flashcard</p>
              <p style={{ marginTop: 6 }}>Pilih <b>Jenis kartu</b> dan <b>Jumlah kartu</b> di atas, lalu buat flashcard untuk menghafal istilah penting.</p>
              <button className="cb" type="button" onClick={genCards} disabled={loading !== null || !canUseText} style={{ marginTop: 14 }}>
                Buat flashcard
              </button>
              {!canUseText && <p className="small" style={{ marginTop: 8 }}>Perlu teks materi yang cukup sebelum flashcard bisa dibuat.</p>}
            </div>
          )}
          {cards && cards.length > 0 && (
            <div>
              <div className="qn" style={{ marginBottom: 8 }}>
                <span>Kartu {cardIdx + 1} dari {cards.length}</span>
                <span className="small">Klik kartu untuk membalik</span>
              </div>
              <button type="button" className={`fc ${flipped ? 'bk2' : ''}`} onClick={() => setFlipped(f => !f)} style={{ cursor: 'pointer', border: 0, width: '100%' }}>
                <div>
                  <small>{flipped ? 'Definisi / Jawaban' : (cardStyle === 'tanya_jawab' ? 'Pertanyaan' : 'Istilah / Konsep')}</small>
                  <b style={{ fontSize: flipped ? 20 : 30 }}>{flipped ? cards[cardIdx].back : cards[cardIdx].front}</b>
                </div>
              </button>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <button className="cb w sm" onClick={() => { setCardIdx(i => Math.max(0, i - 1)); setFlipped(false) }} disabled={cardIdx === 0}>Sebelumnya</button>
                <button className="cb sm" onClick={() => { setCardIdx(i => Math.min(cards.length - 1, i + 1)); setFlipped(false) }} disabled={cardIdx === cards.length - 1}>Berikutnya</button>
              </div>
            </div>
          )}
        </div>
      )}
{tab === 'tutor' && (
        <div className="card white">
          <div className="toprow" style={{ alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Tanya Tutor</h2>
              <p className="muted">Tanya jawab berdasarkan isi materi. Jika di luar materi, tutor akan bilang.</p>
            </div>
          </div>

          <div style={{ background: 'var(--pn2)', borderRadius: 20, padding: 16, minHeight: 320, maxHeight: 520, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.length === 0 && (
              canUseText
                ? <div className="msg ai">Halo! Aku tutor untuk materi &quot;{material.title}&quot;. Tanyakan apa saja yang ada di materi ini.</div>
                : <div className="msg ai">Tutor butuh teks materi yang cukup. Unggah ulang file yang berisi teks agar tanya jawab bisa dimulai.</div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'ai'}`}>{m.content}</div>
            ))}
            {loading === 'chat' && <div className="msg ai"><span className="spin" style={{ width: 16, height: 16, borderWidth: 2 }} /> Tutor sedang menjawab...</div>}
            <div ref={chatEndRef} />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'flex-end' }}>
            <textarea
              className="in"
              style={{ flex: 1, minHeight: 52, maxHeight: 140 }}
              placeholder={canUseText ? 'Contoh: Jelaskan poin utama materi ini dengan bahasa sederhana' : 'Teks materi belum cukup untuk tanya jawab'}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat() } }}
              disabled={!canUseText || loading === 'chat'}
            />
            <button className="cb" style={{ marginTop: 0 }} onClick={sendChat} disabled={loading === 'chat' || !canUseText || !draft.trim()}>Kirim</button>
          </div>
          <p className="small" style={{ marginTop: 8 }}>Tutor menjawab berdasarkan materi yang kamu unggah. Tekan Enter untuk kirim, Shift+Enter untuk baris baru.</p>
        </div>
      )}
    </div>
  )
}
