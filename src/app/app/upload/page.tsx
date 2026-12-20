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
  const [files, setFiles] = useState<File[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [status, setStatus] = useState('')

  const isImage = (f: File) => /\.(png|jpe?g|webp)$/i.test(f.name)
  const hasImage = files.some(isImage)
  const isPackage = files.length > 1
  const totalSize = files.reduce((s, f) => s + f.size, 0)

  function addFiles(incoming: FileList | File[]) {
    const list = Array.from(incoming)
    if (!list.length) return
    setFiles((prev) => {
      const next = [...prev]
      for (const f of list) {
        const exists = next.some((x) => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)
        if (!exists) next.push(f)
      }
      return next
    })
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setErr('')
    if (files.length === 0 && !text.trim()) {
      setErr('Pilih minimal satu file atau tempel teks materi dulu.')
      return
    }
    setLoading(true)
    setStatus(
      files.length === 0
        ? 'Menyimpan catatan...'
        : files.length === 1
          ? hasImage
            ? 'Membaca gambar (OCR)...'
            : 'Mengekstrak teks dari file...'
          : `Memproses 1/${files.length} file...`,
    )
    try {
      const fd = new FormData()
      if (title.trim()) fd.set('title', title.trim())
      for (const f of files) fd.append('file', f)
      if (text.trim()) fd.set('text', text.trim())
      const res = await fetch('/api/materials', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mengunggah materi.')
      setStatus('Berhasil! Membuka materi...')
      toast.show(
        files.length > 1 ? `${files.length} file berhasil digabung jadi satu set belajar.` : 'Materi berhasil disimpan.',
        'success',
      )
      router.push(`/app/material/${(data as any).id}?setup=1`)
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
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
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
          Bisa pilih beberapa file sekaligus (mis. pertemuan 1–10) lalu digabung jadi satu paket belajar.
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
              label="1. Nama set belajar (opsional)"
              hint={
                isPackage
                  ? 'Ini jadi nama draf/set belajarmu. Kosongkan untuk nama otomatis (mis. "Paket materi (10 file)").'
                  : 'Ini jadi nama draf/set belajarmu. Kosongkan untuk memakai nama file.'
              }
            >
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isPackage ? 'Contoh: Set Belajar Basis Data (Pertemuan 1-10)' : 'Contoh: Basis Data - Pertemuan 3'}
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
                  Bisa pilih lebih dari satu file (Pertemuan 1–10). PDF, PPT/PPTX, DOCX, TXT/MD/CSV, atau foto PNG/JPG/WEBP (maks. 10 MB per file)
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED}
                  multiple
                  onChange={(e) => {
                    if (e.target.files?.length) addFiles(e.target.files)
                    e.target.value = ''
                  }}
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
                    {files.length > 0 ? 'Tambah file lain' : 'Pilih file'}
                  </Button>
                  {files.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={loading}
                      onClick={() => {
                        setFiles([])
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                    >
                      Hapus semua
                    </Button>
                  )}
                </div>

                {files.length > 0 && (
                  <div className="mt-4 space-y-2 text-left">
                    {isPackage && (
                      <p className="text-xs font-medium text-accent">
                        {files.length} file akan digabung jadi 1 materi paket belajar.
                      </p>
                    )}
                    <ul className="space-y-1.5">
                      {files.map((f, i) => (
                        <li
                          key={`${f.name}-${f.size}-${f.lastModified}`}
                          className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs text-ink shadow-sm"
                        >
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-alt text-[10px] font-semibold text-muted">
                            {i + 1}
                          </span>
                          <FileText size={14} strokeWidth={1.8} className="shrink-0 text-accent" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
                          <Badge tone="neutral">{kindOf(f.name)}</Badge>
                          <span className="shrink-0 text-muted">{fmtSize(f.size)}</span>
                          {isImage(f) && <Badge tone="accent">OCR</Badge>}
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => removeFile(i)}
                            aria-label={`Hapus ${f.name}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-ink"
                          >
                            <X size={13} strokeWidth={1.8} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted">Total {files.length} file · {fmtSize(totalSize)}</p>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted">
                Maksimal 10 MB per file. Beberapa file akan digabung jadi satu materi agar ringkasan, kuis, dan flashcard mencakup semuanya.
              </p>
            </div>

            <Field
              label="Atau tempel teks catatan"
              hint="Bisa dipakai bersama file. Catatan akan digabung ke materi yang sama (berguna untuk rangkuman pertemuan)."
            >
              <Textarea
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tempel catatan kuliah di sini (opsional, bisa digabung dengan file)..."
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
                <Progress indeterminate label={status || 'Memproses materi...'} />
                <p className="text-xs text-muted">
                  {isPackage
                    ? `Menggabungkan ${files.length} file jadi satu paket belajar. File gambar (OCR) bisa lebih lama.`
                    : hasImage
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
