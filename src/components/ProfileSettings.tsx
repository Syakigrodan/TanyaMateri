'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, KeyRound, Trash2, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { LogoutButton } from '@/components/LogoutButton'
import { SplashOverlay } from '@/components/SplashOverlay'
import { Button, Card, CardBody, Dialog, useToast } from '@/components/ui'

export function ProfileSettings({
  initialName,
  email,
  provider,
}: {
  initialName: string
  email: string
  provider: 'google' | 'email' | 'other'
}) {
  const router = useRouter()
  const toast = useToast()
  const [name, setName] = useState(initialName)
  const [savingName, setSavingName] = useState(false)

  const [pwOpen, setPwOpen] = useState(false)
  const [pw1, setPw1] = useState('')
  const [pw2, setPw2] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const [dataOpen, setDataOpen] = useState(false)
  const [dataConfirm, setDataConfirm] = useState('')
  const [deletingData, setDeletingData] = useState(false)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  const [leaving, setLeaving] = useState(false)
  const [leaveMessage, setLeaveMessage] = useState('Menyiapkan meja belajarmu...')

  function beginLeave(message: string) {
    setLeaveMessage(message)
    setLeaving(true)
  }

  async function saveName() {
    const next = name.trim()
    if (!next) { toast.show('Nama tidak boleh kosong.', 'danger'); return }
    if (next === initialName) { toast.show('Nama tidak berubah.', 'neutral'); return }
    setSavingName(true)
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal menyimpan nama.')
      toast.show('Nama berhasil diperbarui.', 'success')
      router.refresh()
    } catch (e: any) {
      toast.show(e.message || 'Gagal menyimpan nama.', 'danger')
    } finally {
      setSavingName(false)
    }
  }

  async function changePassword() {
    if (pw1.length < 8) { toast.show('Kata sandi baru minimal 8 karakter.', 'danger'); return }
    if (pw1 !== pw2) { toast.show('Konfirmasi kata sandi tidak cocok.', 'danger'); return }
    setSavingPw(true)
    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw1, confirm: pw2 }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal mengganti kata sandi.')
      setPw1(''); setPw2(''); setPwOpen(false)
      toast.show('Kata sandi berhasil diperbarui.', 'success')
    } catch (e: any) {
      toast.show(e.message || 'Gagal mengganti kata sandi.', 'danger')
    } finally {
      setSavingPw(false)
    }
  }

  async function deleteAllData() {
    if (dataConfirm.trim() !== 'HAPUS DATA') { toast.show('Ketik HAPUS DATA untuk konfirmasi.', 'danger'); return }
    setDeletingData(true)
    try {
      const res = await fetch('/api/account/data', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: dataConfirm.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal menghapus data belajar.')
      setDataOpen(false); setDataConfirm('')
      toast.show('Semua data belajar berhasil dihapus.', 'success')
      beginLeave('Membersihkan data belajarmu...')
      try { sessionStorage.setItem('tm-skip-splash-once', String(Date.now())) } catch {}
      await new Promise((r) => setTimeout(r, 700))
      window.location.href = '/app'
    } catch (e: any) {
      setLeaving(false)
      toast.show(e.message || 'Gagal menghapus data belajar.', 'danger')
    } finally {
      setDeletingData(false)
    }
  }

  async function deleteAccount() {
    if (deleteConfirm.trim() !== 'HAPUS') { toast.show('Ketik HAPUS untuk konfirmasi.', 'danger'); return }
    setDeletingAccount(true)
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: deleteConfirm.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((data as any)?.error || 'Gagal menghapus akun.')
      setDeleteOpen(false)
      beginLeave('Menghapus akunmu...')
      await new Promise((r) => setTimeout(r, 80))
      const supabase = createClient()
      await supabase.auth.signOut()
      try { sessionStorage.setItem('tm-skip-splash-once', String(Date.now())) } catch {}
      await new Promise((r) => setTimeout(r, 550))
      window.location.href = '/'
    } catch (e: any) {
      setLeaving(false)
      toast.show(e.message || 'Gagal menghapus akun.', 'danger')
      setDeletingAccount(false)
    }
  }

  return (
    <div className="space-y-6">
      <SplashOverlay show={leaving} message={leaveMessage} />
      <Card>
        <CardBody className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Informasi akun</h2>
              <p className="mt-1 text-sm text-muted">Perbarui nama tampilan yang muncul di aplikasi.</p>
            </div>
            <LogoutButton onBeforeLogout={() => beginLeave('Sampai jumpa lagi...')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-ink">Nama tampilan</span>
              <input
                className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder="Nama kamu"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-ink">Email</span>
              <input
                className="h-10 rounded-md border border-border bg-surface-alt px-3 text-sm text-muted"
                value={email}
                readOnly
                disabled
              />
              <span className="text-xs text-muted">Email tidak diubah dari halaman ini.</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => { void saveName() }} loading={savingName} disabled={savingName || name.trim() === initialName}>
              <UserRound size={14} strokeWidth={1.8} aria-hidden="true" />
              Simpan nama
            </Button>
            <p className="text-xs text-muted">Metode masuk: <span className="font-medium text-ink">{provider === 'google' ? 'Google' : provider === 'email' ? 'Email & kata sandi' : 'Akun terhubung'}</span></p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Keamanan</h2>
            <p className="mt-1 text-sm text-muted">Kelola kata sandi akunmu.</p>
          </div>

          {provider === 'email' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-alt/30 p-4">
              <div>
                <p className="text-sm font-medium text-ink">Kata sandi</p>
                <p className="text-xs text-muted">Ganti kata sandi untuk login email kamu.</p>
              </div>
              <Button type="button" variant="secondary" onClick={() => setPwOpen(true)}>
                <KeyRound size={14} strokeWidth={1.8} aria-hidden="true" />
                Ganti kata sandi
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface-alt/30 p-4 text-sm text-muted">
              Akun ini masuk dengan <span className="font-medium text-ink">Google</span>. Kata sandi dikelola oleh Google, bukan dari TanyaMateri.
            </div>
          )}
        </CardBody>
      </Card>

      <Card className="border-danger/20">
        <CardBody className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Zona berbahaya</h2>
            <p className="mt-1 text-sm text-muted">Aksi di sini permanen. Baca keterangan sebelum lanjut.</p>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-alt/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">Hapus semua data belajar</p>
              <p className="text-xs text-muted">Hapus semua materi, ringkasan, kuis, flashcard, chat, dan nilai. Akun tetap ada.</p>
            </div>
            <Button type="button" variant="secondary" className="border-danger/30 text-danger hover:bg-danger-soft/40" onClick={() => setDataOpen(true)}>
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              Hapus data belajar
            </Button>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-danger/25 bg-danger-soft/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-danger">Hapus akun</p>
              <p className="text-xs text-muted">Hapus akun dan semua data secara permanen. Tindakan ini tidak bisa dibatalkan.</p>
            </div>
            <Button type="button" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              Hapus akun
            </Button>
          </div>
        </CardBody>
      </Card>

      <Dialog open={pwOpen} onClose={() => { if (!savingPw) { setPwOpen(false); setPw1(''); setPw2('') } }} title="Ganti kata sandi" description="Masukkan kata sandi baru untuk akun email kamu.">
        <div className="space-y-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-ink">Kata sandi baru</span>
            <input type="password" className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" value={pw1} onChange={(e)=>setPw1(e.target.value)} minLength={8} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-ink">Konfirmasi kata sandi baru</span>
            <input type="password" className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" value={pw2} onChange={(e)=>setPw2(e.target.value)} minLength={8} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setPwOpen(false); setPw1(''); setPw2('') }} disabled={savingPw}>Batal</Button>
            <Button type="button" onClick={() => { void changePassword() }} loading={savingPw} disabled={savingPw}>Simpan kata sandi</Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={dataOpen} onClose={() => { if (!deletingData) { setDataOpen(false); setDataConfirm('') } }} title="Hapus semua data belajar?" description="Ini akan menghapus semua materi, ringkasan, kuis, flashcard, riwayat chat, dan nilai. Akun kamu tetap aktif." icon={<AlertTriangle size={20} strokeWidth={1.8} aria-hidden="true" />} tone="danger">
        <div className="space-y-3">
          <p className="text-sm text-muted">Ketik <span className="font-semibold text-ink">HAPUS DATA</span> untuk konfirmasi.</p>
          <input className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" value={dataConfirm} onChange={(e)=>setDataConfirm(e.target.value)} placeholder="HAPUS DATA" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setDataOpen(false); setDataConfirm('') }} disabled={deletingData}>Batal</Button>
            <Button type="button" variant="danger" onClick={() => { void deleteAllData() }} loading={deletingData} disabled={deletingData || dataConfirm.trim() !== 'HAPUS DATA'}>Hapus data belajar</Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={deleteOpen} onClose={() => { if (!deletingAccount) { setDeleteOpen(false); setDeleteConfirm('') } }} title="Hapus akun permanen?" description={`Akun ${email} dan semua data belajarmu akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`} icon={<Trash2 size={20} strokeWidth={1.8} aria-hidden="true" />} tone="danger">
        <div className="space-y-3">
          <div className="rounded-md border border-danger/20 bg-danger-soft/10 px-3 py-2 text-xs text-muted">Yang terhapus: akun, profil, materi, ringkasan, kuis, flashcard, riwayat chat, dan nilai.</div>
          <p className="text-sm text-muted">Ketik <span className="font-semibold text-ink">HAPUS</span> untuk konfirmasi.</p>
          <input className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" value={deleteConfirm} onChange={(e)=>setDeleteConfirm(e.target.value)} placeholder="HAPUS" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setDeleteOpen(false); setDeleteConfirm('') }} disabled={deletingAccount}>Batal</Button>
            <Button type="button" variant="danger" onClick={() => { void deleteAccount() }} loading={deletingAccount} disabled={deletingAccount || deleteConfirm.trim() !== 'HAPUS'}>Hapus akun permanen</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
