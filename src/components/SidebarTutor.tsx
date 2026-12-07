'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

type Msg = { role: 'user' | 'assistant'; content: string }
type RecentMat = { id: string; title: string; file_type?: string | null }

export function SidebarTutor({ materialId }: { materialId: string | null }) {
  const [recent, setRecent] = useState<RecentMat[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [title, setTitle] = useState('')
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [err, setErr] = useState('')
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!materialId) {
      setMessages([]); setTitle(''); setErr(''); setDraft('')
      fetch('/api/materials')
        .then((r) => r.json())
        .then((d) => {
          const items = Array.isArray(d?.materials) ? d.materials.slice(0, 4) : []
          setRecent(items)
        })
        .catch(() => {})
      return
    }
    let cancelled = false
    setLoadingMsgs(true)
    setErr('')
    fetch(`/api/materials/${materialId}/chat`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d?.error || 'Gagal memuat chat.')
        return d
      })
      .then((d) => {
        if (cancelled) return
        setMessages(Array.isArray(d.messages) ? d.messages.map((m: any) => ({ role: m.role, content: String(m.content || '') })) : [])
        setTitle(d?.material?.title || '')
      })
      .catch((e: any) => { if (!cancelled) setErr(e?.message || 'Gagal memuat chat.') })
      .finally(() => { if (!cancelled) setLoadingMsgs(false) })
    return () => { cancelled = true }
  }, [materialId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send() {
    const msg = draft.trim()
    if (!msg || !materialId || loading) return
    setErr('')
    setDraft('')
    setMessages((m) => [...m, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const res = await fetch(`/api/materials/${materialId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mengirim pesan.')
      setMessages((m) => [...m, { role: 'assistant', content: String((data as any).reply || '') }])
    } catch (e: any) {
      setErr(e?.message || 'Gagal mengirim pesan.')
    } finally {
      setLoading(false)
    }
  }

  if (!materialId) {
    return (
      <>
        <div className="ch">
          <h3 style={{ color: 'var(--tx)', fontSize: 28 }}>Tanya Tutor</h3>
          <div className="dots" aria-hidden="true"><i /></div>
        </div>
        <div className="ctx">
          <div><b>Belum ada materi aktif</b><span>Buka salah satu materi dulu, lalu tanya tutor dari sidebar ini.</span></div>
        </div>
        <div className="msgs" style={{ paddingTop: 18 }}>
          <div className="msg ai">Halo! Buka materi, lalu aku bisa menjawab pertanyaan hanya dari isi materi itu.</div>
          <div className="msg ai">Contoh: &quot;Jelaskan bagian ini dengan lebih sederhana.&quot;</div>
        </div>
        {recent.length > 0 && (
          <div style={{ margin: '10px 0 6px' }}>
            <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 8px', color: 'var(--tx)' }}>Materi terbaru</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recent.map((m) => (
                <Link key={m.id} href={`/app/material/${m.id}`} style={{ textDecoration: 'none', padding: '10px 12px', borderRadius: 12, background: '#fff', border: '1px solid #EFE6DE', color: 'var(--tx)', fontSize: 14, fontWeight: 600 }}>
                  {m.title.length > 42 ? m.title.slice(0, 40) + '...' : m.title}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
          <Link className="badge" href="/app/upload" style={{ textDecoration: 'none' }}>Unggah materi</Link>
          <Link className="badge" href="/app/library" style={{ textDecoration: 'none' }}>Buka pustaka</Link>
        </div>
        <div className="comp" style={{ marginTop: 'auto' }}>
          <textarea placeholder="Buka materi untuk mulai bertanya..." disabled style={{ opacity: .7 }} />
          <button className="send" type="button" disabled aria-label="Kirim">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg>
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <div className="ch">
        <h3 style={{ color: 'var(--tx)', fontSize: 28 }}>Tanya Tutor</h3>
        <div className="dots" aria-hidden="true"><i /></div>
      </div>
      <div className="ctx">
        <div>
          <b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title || 'Materi aktif'}</b>
          <span>Jawaban hanya berdasarkan materi ini.</span>
        </div>
      </div>

      {err && <div className="err on" style={{ margin: '10px 0' }}>{err}</div>}

      <div className="msgs" style={{ paddingTop: 18, overflowY: 'auto' }}>
        {loadingMsgs ? (
          <div className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className="spin" /> Memuat chat...</div>
        ) : messages.length === 0 ? (
          <div className="msg ai">Halo! Aku siap menjawab pertanyaan tentang materi ini. Coba tanya bagian yang belum kamu pahami.</div>
        ) : (
          messages.map((m, i) => <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'ai'}`}>{m.content}</div>)
        )}
        {loading && <div className="msg ai"><span className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className="spin" /> Tutor sedang menjawab...</span></div>}
        <div ref={endRef} />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
        <button type="button" className="badge" onClick={() => setDraft('Jelaskan materi ini dengan bahasa yang lebih sederhana.')} style={{ cursor: 'pointer' }}>Jelaskan lebih sederhana</button>
        <button type="button" className="badge" onClick={() => setDraft('Apa poin paling penting dari materi ini?')} style={{ cursor: 'pointer' }}>Poin penting</button>
      </div>

      <div className="comp" style={{ marginTop: 'auto' }}>
        <textarea
          placeholder="Tanya tentang materi ini..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
          disabled={loading}
        />
        <button className="send" type="button" onClick={() => void send()} disabled={loading || !draft.trim()} aria-label="Kirim">
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg>
        </button>
      </div>
    </>
  )
}
