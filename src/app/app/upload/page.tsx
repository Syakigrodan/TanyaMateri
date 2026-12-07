'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function UploadPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [status, setStatus] = useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (!file && !text.trim()) { setErr('Pilih file atau tempel teks materi dulu.'); return }
    setLoading(true)
    setStatus('Mengunggah dan mengekstrak materi...')
    try {
      const fd = new FormData()
      if (title.trim()) fd.set('title', title.trim())
      if (file) fd.set('file', file)
      if (text.trim()) fd.set('text', text.trim())
      const res = await fetch('/api/materials', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mengunggah materi.')
      setStatus('Berhasil! Membuka materi...')
      router.push(`/app/material/${(data as any).id}`)
      router.refresh()
    } catch (e: any) {
      setErr(e?.message || 'Gagal mengunggah materi.')
      setStatus('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="sec" style={{ marginTop: 0 }}>
        <div>
          <h2 style={{ fontSize: 28 }}>Unggah materi</h2>
          <p className="sub">Nama materi bebas. Tidak perlu pilih mata kuliah.</p>
        </div>
      </div>

      <div className="card white" style={{ maxWidth: 860 }}>
        {err && <div className="err on" style={{ marginBottom: 12 }}>{err}</div>}
        {status && !err && <div className="okmsg on" style={{ marginBottom: 12 }}>{status}</div>}

        <form onSubmit={onSubmit}>
          <label className="f" style={{ marginTop: 0 }}><span>Nama materi</span>
            <input className="in" value={title} onChange={e => setTitle(e.target.value)} placeholder="Contoh: Basis Data - Normalisasi" />
          </label>

          <div style={{ marginTop: 18 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>File materi (opsional kalau isi teks)</div>
            <div className="drop">
              <div className="big" style={{ fontSize: 28 }}>+</div>
              <p style={{ fontWeight: 700, fontSize: 18 }}>Pilih file materi</p>
              <p className="muted" style={{ marginTop: 4 }}>PDF, PPTX, DOCX, TXT/MD, atau foto (PNG/JPG/WEBP)</p>
              <div style={{ marginTop: 14 }}>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
              </div>
              {file && <p className="small" style={{ marginTop: 10 }}>Dipilih: <b>{file.name}</b> ({Math.ceil(file.size / 1024)} KB)</p>}
            </div>
          </div>

          <label className="f"><span>Atau tempel teks catatan</span>
            <textarea className="in" value={text} onChange={e => setText(e.target.value)} placeholder="Tempel catatan kuliah di sini..." />
          </label>

          <div className="chips" style={{ justifyContent: 'flex-start', marginTop: 14 }}>
            <span>PDF</span><span>PPT/PPTX</span><span>DOCX</span><span>Teks</span><span>Foto/OCR</span>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="cb" type="submit" disabled={loading}>{loading ? 'Memproses...' : 'Simpan & proses materi'}</button>
            <button className="cb w" type="button" onClick={() => router.push('/app')} disabled={loading}>Batal</button>
            {loading && <span className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className="spin" /> Mengekstrak teks dari materi...</span>}
          </div>
        </form>
      </div>

      <div className="warn" style={{ marginTop: 16, maxWidth: 860 }}>
        Catatan: file hanya bisa diakses pemilik akun. API key AI disimpan di server. Untuk foto/papan tulis, kualitas OCR tergantung kejelasan gambar.
      </div>
    </div>
  )
}
