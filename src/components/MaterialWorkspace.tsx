'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type Material = { id: string; title: string; fileName: string | null; fileType: string | null; extractedText: string; createdAt: string }
type Summary = { poin_utama: string[]; ringkasan: string; topik?: string[] } | null
type QuizQ = {
  type?: 'mc' | 'essay'
  question: string
  options?: string[]
  answer_index?: number
  explanation: string
  topic?: string
  points?: number
  sample_answer?: string
}
type Quiz = { id: string; questions: QuizQ[] } | null
type Flashcard = { front: string; back: string }
type Msg = { id?: string; role: 'user' | 'assistant'; content: string }
type Attempt = { id: string; score: number; total: number; weak_topics: any; created_at: string; answers: any }

const tabs = [
  { key: 'ringkasan', label: 'Ringkasan' },
  { key: 'kuis', label: 'Kuis' },
  { key: 'flashcard', label: 'Flashcard' },
  { key: 'tutor', label: 'Tanya Tutor' },
] as const
type TabKey = typeof tabs[number]['key']

export function MaterialWorkspace({ material, initialSummary, initialQuiz, initialFlashcards, initialMessages, initialAttempts }: {
  material: Material
  initialSummary: Summary
  initialQuiz: Quiz
  initialFlashcards: Flashcard[] | null
  initialMessages: Msg[]
  initialAttempts: Attempt[]
}) {
  const router = useRouter()
  const [tab, setTab] = useState<TabKey>('ringkasan')
  const [summary, setSummary] = useState<Summary>(initialSummary)
  const [quiz, setQuiz] = useState<Quiz>(initialQuiz)
  const [cards, setCards] = useState<Flashcard[] | null>(initialFlashcards)
  const [messages, setMessages] = useState<Msg[]>(initialMessages || [])
  const [attempts, setAttempts] = useState<Attempt[]>(initialAttempts || [])

  const [loading, setLoading] = useState<string | null>(null)
  const [err, setErr] = useState<string>('')
  const [notice, setNotice] = useState<string>('')
  const [deleting, setDeleting] = useState(false)

  // quiz state
  const [answers, setAnswers] = useState<Record<number, number | string>>({})
  const [result, setResult] = useState<{ score: number; total: number; per: any[] } | null>(null)
  const [simpleExp, setSimpleExp] = useState<Record<number, string>>({})
  const [simpleLoading, setSimpleLoading] = useState<number | null>(null)

  // flashcard state
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // chat
  const [draft, setDraft] = useState('')
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  const canUseText = material.extractedText && material.extractedText.trim().length > 30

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
      const data = await postJson(`/api/materials/${material.id}/quiz`)
      setQuiz({ id: data.quizId, questions: data.questions })
      setAnswers({}); setResult(null); setSimpleExp({})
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
    const unanswered = quiz.questions.findIndex((_, i) => answers[i] === undefined)
    if (unanswered !== -1) { setErr(`Jawab dulu soal nomor ${unanswered + 1}.`); return }
    setErr(''); setLoading('attempt')
    try {
      const data = await postJson(`/api/materials/${material.id}/attempt`, { quizId: quiz.id, answers })
      setResult(data.result)
      setAttempts(prev => [data.attempt, ...prev].slice(0, 5))
      setNotice('Kuis dinilai. Lihat penjelasan di bawah.')
    } catch (e: any) { setErr(e.message) } finally { setLoading(null) }
  }

  async function explainSimpler(i: number) {
    if (!quiz) return
    const q = quiz.questions[i]
    setSimpleLoading(i)
    try {
      const type = q.type === 'essay' ? 'essay' : 'mc'
      const userAnswer = type === 'essay'
        ? String(answers[i] ?? '')
        : String(q.options?.[Number(answers[i])] ?? '')
      const correctAnswer = type === 'essay'
        ? String(q.sample_answer || q.explanation || '')
        : String(q.options?.[Number(q.answer_index)] ?? '')
      const data = await postJson(`/api/materials/${material.id}/explain`, {
        question: q.question,
        options: q.options || [],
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
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="pill">{(material.fileType || 'materi').toUpperCase()}</span>
            {material.fileName && <span className="badge">{material.fileName}</span>}
          </div>
          <h1 style={{ fontSize: 30 }}>{material.title}</h1>
          <p className="sub">Pilih mode belajar. Semua jawaban AI dibatasi pada materi ini.</p>
        </div>
        <button className="cb sm w" type="button" onClick={deleteMaterial} disabled={deleting || loading !== null} style={{ marginTop: 0, color: '#B23B34' }}>
          {deleting ? 'Menghapus...' : 'Hapus materi'}
        </button>
      </div>

      {!canUseText && <div className="warn" style={{ marginBottom: 12 }}>Teks materi kosong atau terlalu pendek. Coba unggah ulang file yang berisi teks.</div>}
      {err && <div className="err on" style={{ marginBottom: 12 }}>{err}</div>}
      {notice && <div className="okmsg on" style={{ marginBottom: 12 }}>{notice}</div>}

      <div className="seg" style={{ margin: '10px 0 18px' }}>
        {tabs.map(t => (
          <button key={t.key} className={tab === t.key ? 'on' : ''} onClick={() => { setTab(t.key); setErr(''); setNotice('') }}>{t.label}</button>
        ))}
      </div>

      {tab === 'ringkasan' && (
        <div className="card white">
          <div className="toprow" style={{ alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Ringkasan</h2>
              <p className="muted">Poin penting per topik dari materi.</p>
            </div>
            <button className="cb sm" onClick={genSummary} disabled={loading !== null || !canUseText}>
              {loading === 'summary' ? 'Membuat...' : (summary ? 'Buat ulang ringkasan' : 'Buat ringkasan')}
            </button>
          </div>
          {loading === 'summary' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang merangkum materi...</p>}
          {!summary && !loading && <div className="empty">Belum ada ringkasan. Klik <b>Buat ringkasan</b>.</div>}
          {summary && (
            <div className="read">
              {summary.ringkasan && <p style={{ marginBottom: 14 }}>{summary.ringkasan}</p>}
              {Array.isArray(summary.poin_utama) && summary.poin_utama.length > 0 && (
                <>
                  <h3>Poin utama</h3>
                  <ul>{summary.poin_utama.map((p, i) => <li key={i}>{p}</li>)}</ul>
                </>
              )}
              {Array.isArray(summary.topik) && summary.topik.length > 0 && (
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
          <div className="toprow" style={{ alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Kuis</h2>
              <p className="muted">Soal pilihan ganda dan esai dari materi ini. Lihat poin per soal dan nilai akhirnya.</p>
            </div>
            <button className="cb sm" onClick={genQuiz} disabled={loading !== null || !canUseText}>
              {loading === 'quiz' ? 'Membuat...' : (quiz ? 'Buat kuis baru' : 'Buat kuis')}
            </button>
          </div>
          {loading === 'quiz' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang membuat soal...</p>}
          {!quiz && !loading && <div className="empty">Belum ada kuis. Klik <b>Buat kuis</b> untuk mulai.</div>}

          {quiz && (
            <div style={{ marginTop: 10 }}>
              {(() => {
                const totalPoints = quiz.questions.reduce((s, q) => s + (Number(q.points) > 0 ? Number(q.points) : ((q.type === 'essay' ? 20 : 10))), 0)
                return <div className="small" style={{ marginBottom: 12 }}>Total {quiz.questions.length} soal • {totalPoints} poin</div>
              })()}
              {quiz.questions.map((q, i) => {
                const chosen = answers[i]
                const per = result?.per?.[i]
                const graded = !!result
                const type = q.type === 'essay' ? 'essay' : 'mc'
                const pts = Number(q.points) > 0 ? Number(q.points) : (type === 'essay' ? 20 : 10)
                return (
                  <div key={i} style={{ marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid #EFE6DE' }}>
                    <div className="qn">
                      <span>Soal {i + 1} dari {quiz.questions.length} • {type === 'essay' ? 'Esai' : 'Pilihan ganda'} • {pts} poin</span>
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
                          onChange={(e) => !graded && setAnswers(a => ({ ...a, [i]: e.target.value }))}
                          disabled={graded}
                        />
                        {!graded && <p className="small" style={{ marginTop: 6 }}>Jawab singkat tapi jelas sesuai materi.</p>}
                      </div>
                    ) : (
                      <div>
                        {(q.options || []).map((opt, oi) => {
                          let cls = 'op'
                          if (graded) {
                            if (oi === q.answer_index) cls += ' ok'
                            else if (oi === chosen) cls += ' bad'
                          } else if (oi === chosen) cls += ' sel'
                          return (
                            <button key={oi} type="button" className={cls} onClick={() => !graded && setAnswers(a => ({ ...a, [i]: oi }))} disabled={graded}>
                              <span className="k">{String.fromCharCode(65 + oi)}</span>
                              <span>{opt}</span>
                              {graded && oi === q.answer_index && <em style={{ color: '#1F6F64' }}>Benar</em>}
                              {graded && oi === chosen && oi !== q.answer_index && <em style={{ color: '#B23B34' }}>Jawabanmu</em>}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {graded && per && (
                      <div className="ex on" style={{ marginTop: 10 }}>
                        <div className="h">
                          <div className="c">{per.correct ? '✓' : '!'}</div>
                          <h3>{per.correct ? 'Benar / Bagus' : 'Perlu diperbaiki'}</h3>
                          <span className="badge" style={{ marginLeft: 'auto' }}>{Number(per.earned || 0)}/{Number(per.points || pts)} poin</span>
                        </div>
                        {type === 'essay' ? (
                          <div>
                            {per.userAnswer ? <p style={{ marginTop: 6 }}><b>Jawabanmu:</b> {per.userAnswer}</p> : <p style={{ marginTop: 6 }}><b>Jawabanmu:</b> (kosong)</p>}
                            {per.sampleAnswer && <p style={{ marginTop: 8 }}><b>Contoh jawaban:</b> {per.sampleAnswer}</p>}
                            {q.explanation && <p style={{ marginTop: 8 }}><b>Catatan:</b> {q.explanation}</p>}
                          </div>
                        ) : (
                          <p>{q.explanation}</p>
                        )}
                        {!per.correct && (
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
                    )}
                  </div>
                )
              })}

              {!result ? (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button className="cb" onClick={submitQuiz} disabled={loading === 'attempt'}>{loading === 'attempt' ? 'Menilai...' : 'Kumpulkan jawaban'}</button>
                  <span className="small">Jawaban dan nilai akan disimpan.</span>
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
                      <button className="cb sm" onClick={() => { setAnswers({}); setResult(null); setSimpleExp({}); }}>Ulangi kuis ini</button>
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
          <div className="toprow" style={{ alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Flashcard</h2>
              <p className="muted">Kartu istilah dan definisi dari materi.</p>
            </div>
            <button className="cb sm" onClick={genCards} disabled={loading !== null || !canUseText}>
              {loading === 'flashcards' ? 'Membuat...' : (cards ? 'Buat ulang flashcard' : 'Buat flashcard')}
            </button>
          </div>
          {loading === 'flashcards' && <p className="small"><span className="spin" style={{ verticalAlign: 'middle' }} /> AI sedang membuat flashcard...</p>}
          {!cards && !loading && <div className="empty">Belum ada flashcard. Klik <b>Buat flashcard</b>.</div>}
          {cards && cards.length > 0 && (
            <div>
              <div className="qn" style={{ marginBottom: 8 }}>
                <span>Kartu {cardIdx + 1} dari {cards.length}</span>
                <span className="small">Klik kartu untuk membalik</span>
              </div>
              <button type="button" className={`fc ${flipped ? 'bk2' : ''}`} onClick={() => setFlipped(f => !f)} style={{ cursor: 'pointer', border: 0, width: '100%' }}>
                <div>
                  <small>{flipped ? 'Jawaban' : 'Istilah / Pertanyaan'}</small>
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
              <div className="msg ai">Halo! Aku tutor untuk materi &quot;{material.title}&quot;. Tanyakan apa saja yang ada di materi ini.</div>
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
              placeholder="Contoh: Jelaskan poin utama materi ini dengan bahasa sederhana"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat() } }}
            />
            <button className="cb" style={{ marginTop: 0 }} onClick={sendChat} disabled={loading === 'chat' || !draft.trim()}>Kirim</button>
          </div>
          <p className="small" style={{ marginTop: 8 }}>Tutor menjawab berdasarkan materi yang kamu unggah. Tekan Enter untuk kirim, Shift+Enter untuk baris baru.</p>
        </div>
      )}
    </div>
  )
}
