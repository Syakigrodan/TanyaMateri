'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

function fmtSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
function kindOf(name: string) {
  const ext = (name.split('.').pop() || '').toLowerCase()
  return ext ? ext.toUpperCase() : 'FILE'
}

export default function UploadPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [status, setStatus] = useState('')

  const isImage = !!file && /\.(png|jpe?g|webp)$/i.test(file.name)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setErr('')
    if (!file && !text.trim()) { setErr('Pilih file atau tempel teks materi dulu.'); return }
    setLoading(true)
    setStatus(isImage ? 'Membaca gambar (OCR)...' : file ? 'Mengekstrak teks dari file...' : 'Menyimpan catatan...')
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
          <p className="sub">Tiga langkah singkat. Nama materi bebas, tidak perlu pilih mata kuliah.</p>
        </div>
      </div>

      <div className="card white" style={{ maxWidth: 860 }}>
        {err && <div className="err on" role="alert" style={{ marginBottom: 12 }}>{err}</div>}
        {status && !loading && !err && <div className="okmsg on" role="status" style={{ marginBottom: 12 }}>{status}</div>}

        <form onSubmit={onSubmit} aria-busy={loading}>
          <label className="f" style={{ marginTop: 0 }}><span>1. Nama materi (opsional)</span>
            <input
              className="in"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Contoh: Basis Data - Normalisasi"
              disabled={loading}
            />
          </label>
          <p className="small" style={{ marginTop: 6 }}>Kosongkan untuk memakai nama file, atau &ldquo;Materi tanpa judul&rdquo; kalau hanya menempel teks.</p>

          <div style={{ marginTop: 22 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>2. Pilih file materi</div>
            <div className="drop" style={{ marginTop: 0 }}>
              <div className="big" style={{ fontSize: 28 }}>+</div>
              <p style={{ fontWeight: 700, fontSize: 18 }}>Pilih file materi</p>
              <p className="muted" style={{ marginTop: 4 }}>PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto (PNG/JPG/WEBP)</p>
              <div style={{ marginTop: 14 }}>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                  disabled={loading}
                />
              </div>
              {file && (
                <p className="small" style={{ marginTop: 10 }}>
                  Dipilih: <b>{file.name}</b> · {kindOf(file.name)} · {fmtSize(file.size)}
                  {isImage ? ' · dibaca dengan OCR' : ''}
                </p>
              )}
            </div>
            <p className="small" style={{ marginTop: 8 }}>Maksimal 10 MB per file. Untuk foto, hasil OCR tergantung kejelasan gambar.</p>
          </div>

          <label className="f"><span>Atau tempel teks catatan</span>
            <textarea
              className="in"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Tempel catatan kuliah di sini..."
              disabled={loading}
            />
          </label>
          <p className="small" style={{ marginTop: 6 }}>Kalau file dan teks diisi keduanya, teks akan digabung.</p>

          <div className="chips" style={{ justifyContent: 'flex-start', marginTop: 14 }}>
            <span>PDF</span><span>PPT/PPTX</span><span>DOCX</span><span>Teks</span><span>Foto/OCR</span>
          </div>

          <div style={{ marginTop: 18 }}>
            <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 14 }}>3. Simpan &amp; proses</div>
            <p className="small" style={{ marginBottom: 10 }}>Teks diekstrak saat diproses. Ringkasan, flashcard, dan kuis bisa dibuat dari halaman materi setelah teks tersedia (minimal 30 karakter).</p>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="cb" type="submit" disabled={loading} style={{ marginTop: 0 }}>{loading ? 'Memproses...' : 'Simpan & proses materi'}</button>
              <button className="cb w" type="button" onClick={() => router.push('/app')} disabled={loading} style={{ marginTop: 0 }}>Batal</button>
              {loading && <span className="small" role="status" aria-live="polite" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className="spin" /> {status}</span>}
            </div>
          </div>
        </form>
      </div>

      <div className="warn" style={{ marginTop: 16, maxWidth: 860 }}>
        Catatan: file hanya bisa diakses pemilik akun. API key AI disimpan di server. Materi butuh teks yang cukup agar ringkasan, kuis, dan flashcard bisa dibuat.
      </div>
    </div>
  )
}
