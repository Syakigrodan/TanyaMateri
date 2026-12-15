'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { UploadCloud, FileText, X, ArrowLeft, AlertTriangle, Info } from 'lucide-react'
import { Badge, Button, Card, CardBody, Field, Input, Progress, Textarea, useToast } from '@/components/ui'

function fmtSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function kindOf(name: string) {
  const ext = (name.split('.').pop() || '').toLowerCase()
  return ext ? ext.toUpperCase() : 'FILE'
}

const ACCEPTED = '.pdf,.ppt,.pptx,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp'

export default function UploadPage() {
  const router = useRouter()
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [status, setStatus] = useState('')

  const isImage = !!file && /\.(png|jpe?g|webp)$/i.test(file.name)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setErr('')
    if (!file && !text.trim()) {
      setErr('Pilih file atau tempel teks materi dulu.')
      return
    }
    setLoading(true)
    setStatus(
      isImage
        ? 'Membaca gambar (OCR)...'
        : file
          ? 'Mengekstrak teks dari file...'
          : 'Menyimpan catatan...',
    )
    try {
      const fd = new FormData()
      if (title.trim()) fd.set('title', title.trim())
      if (file) fd.set('file', file)
      if (text.trim()) fd.set('text', text.trim())
      const res = await fetch('/api/materials', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mengunggah materi.')
      setStatus('Berhasil! Membuka materi...')
      toast.show('Materi berhasil disimpan.', 'success')
      router.push(`/app/material/${(data as any).id}`)
      router.refresh()
    } catch (e: any) {
      const msg = e?.message || 'Gagal mengunggah materi.'
      setErr(msg)
      setStatus('')
      toast.show(msg, 'danger')
    } finally {
      setLoading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    if (loading) return
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) setFile(dropped)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline hover:text-ink"
        >
          <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
          Kembali ke beranda
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Unggah materi
        </h1>
        <p className="mt-1 text-sm text-muted">
          Tiga langkah singkat. Nama materi bebas, tidak perlu pilih mata kuliah.
        </p>
      </div>

      <Card>
        <CardBody className="space-y-6 p-6">
          {err && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-[var(--danger)]/40 bg-surface-alt px-4 py-3 text-sm text-[var(--danger)]"
            >
              <AlertTriangle size={17} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </div>
          )}

          {status && !loading && !err && (
            <div
              role="status"
              className="rounded-md border border-[var(--success)]/40 bg-surface-alt px-4 py-3 text-sm text-[var(--success)]"
            >
              {status}
            </div>
          )}

          <form onSubmit={onSubmit} aria-busy={loading} className="space-y-6">
            <Field
              label="1. Nama materi (opsional)"
              hint='Kosongkan untuk memakai nama file, atau "Materi tanpa judul" jika hanya menempel teks.'
            >
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Basis Data - Normalisasi"
                disabled={loading}
              />
            </Field>

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">2. Pilih file materi</p>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  if (!loading) setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                  dragOver
                    ? 'border-accent bg-accent-soft/40'
                    : 'border-border bg-bg/60 hover:border-accent/60'
                }`}
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface text-accent shadow-sm">
                  <UploadCloud size={22} strokeWidth={1.8} aria-hidden="true" />
                </div>
                <p className="font-display text-base font-semibold text-ink">
                  Tarik &amp; letakkan file di sini, atau pilih dari perangkat
                </p>
                <p className="mt-1 text-xs text-muted">
                  PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto PNG/JPG/WEBP (maks. 10 MB)
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED}
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  disabled={loading}
                  className="sr-only"
                  id="tm-upload-file"
                />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={loading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Pilih file
                  </Button>
                </div>

                {file && (
                  <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-ink shadow-sm">
                    <FileText size={14} strokeWidth={1.8} className="shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate font-medium">{file.name}</span>
                    <Badge tone="neutral">{kindOf(file.name)}</Badge>
                    <span className="shrink-0 text-muted">{fmtSize(file.size)}</span>
                    {isImage && <Badge tone="accent">OCR</Badge>}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setFile(null)
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                      aria-label="Hapus file terpilih"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-ink"
                    >
                      <X size={13} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted">
                Maksimal 10 MB per file. Untuk foto, hasil OCR bergantung pada kejelasan tulisan.
              </p>
            </div>

            <Field
              label="Atau tempel teks catatan"
              hint="Jika file dan teks diisi keduanya, teks akan digabung."
            >
              <Textarea
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tempel catatan kuliah di sini..."
                disabled={loading}
              />
            </Field>

            <div className="flex flex-wrap gap-1.5">
              {['PDF', 'PPT/PPTX', 'DOCX', 'Teks', 'Foto/OCR'].map((tag) => (
                <Badge key={tag} tone="neutral">
                  {tag}
                </Badge>
              ))}
            </div>

            {loading && (
              <div role="status" aria-live="polite" className="space-y-2 rounded-md border border-border bg-surface-alt/60 p-3.5">
                <Progress value={isImage ? 60 : 75} label={status || 'Memproses materi...'} />
                <p className="text-xs text-muted">
                  {isImage
                    ? 'Membaca teks dari gambar membutuhkan beberapa detik...'
                    : 'Mengekstrak teks dan menyiapkan materi...'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button type="submit" loading={loading}>
                {loading ? 'Memproses...' : 'Simpan & proses materi'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={() => router.push('/app')}
              >
                Batal
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface px-4 py-3 text-xs text-muted">
        <Info size={16} strokeWidth={1.8} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
        <p>
          File hanya dapat diakses pemilik akun. Materi butuh minimal 30 karakter teks hasil ekstraksi agar ringkasan, kuis, dan flashcard bisa dibuat.
        </p>
      </div>
    </div>
  )
}
