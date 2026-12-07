import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractFromBuffer, extOf, supportedExt } from '@/lib/extract'
import { ocrImage, friendlyAiError } from '@/lib/ai/provider'
import { randomUUID } from 'crypto'

export const runtime = 'nodejs'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await supabase
    .from('materials')
    .select('id,title,file_type,file_name,created_at')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ materials: data })
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const form = await req.formData()
    const file = form.get('file') as File | null
    const pasted = (form.get('text') as string | null) || ''
    const titleInput = ((form.get('title') as string | null) || '').trim()

    if (!file && !pasted.trim()) {
      return NextResponse.json({ error: 'Pilih file atau tempel teks materi.' }, { status: 400 })
    }

    let extractedText = ''
    let fileName: string | null = null
    let fileType: string | null = null
    let storagePath: string | null = null

    if (file && file.size > 0) {
      fileName = file.name
      const ext = extOf(file.name)
      fileType = ext || 'file'
      if (!supportedExt(ext)) {
        return NextResponse.json({ error: `Format .${ext} belum didukung. Gunakan PDF, PPTX, DOCX, TXT, atau gambar.` }, { status: 400 })
      }
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: 'Ukuran file maksimal 10 MB.' }, { status: 400 })
      }

      const bytes = Buffer.from(await file.arrayBuffer())

      // upload to storage (best effort; continue even if bucket missing? no, better report)
      const path = `${user.id}/${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      const up = await supabase.storage.from('materials').upload(path, bytes, {
        contentType: file.type || undefined,
        upsert: false,
      })
      if (up.error) {
        // still try to continue with extraction, but warn in message
        console.error('Storage upload error:', up.error.message)
        // if bucket missing, this is a setup issue; surface it clearly
        if (up.error.message.toLowerCase().includes('bucket') || up.error.message.toLowerCase().includes('not found')) {
          return NextResponse.json({ error: `Gagal upload ke Storage: ${up.error.message}. Pastikan bucket "materials" sudah dibuat (lihat supabase/schema.sql).` }, { status: 500 })
        }
        // otherwise continue without storage path
      } else {
        storagePath = path
      }

      const extracted = await extractFromBuffer(bytes, file.name, file.type)
      if (extracted.kind === 'image') {
        try {
          extractedText = await ocrImage(extracted.imageBase64!, extracted.mime || 'image/png')
        } catch (e: any) {
          return NextResponse.json({ error: `Gagal membaca teks dari gambar: ${friendlyAiError(e)}` }, { status: 500 })
        }
      } else {
        extractedText = extracted.text
      }
    }

    if (pasted.trim()) {
      extractedText = extractedText ? (extractedText + '\n\n' + pasted.trim()) : pasted.trim()
      if (!fileType) fileType = 'text'
      if (!fileName) fileName = 'catatan.txt'
    }

    extractedText = (extractedText || '').trim()
    if (!extractedText) {
      return NextResponse.json({ error: 'Tidak ada teks yang bisa diekstrak dari materi ini.' }, { status: 400 })
    }
    // cap length for prompts/storage sanity
    const maxChars = 60000
    if (extractedText.length > maxChars) {
      extractedText = extractedText.slice(0, maxChars) + '\n\n[Materi dipotong karena terlalu panjang.]'
    }

    const title = titleInput || (fileName ? fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() : 'Materi tanpa judul')

    const { data, error } = await supabase.from('materials').insert({
      user_id: user.id,
      title,
      file_name: fileName,
      file_type: fileType,
      storage_path: storagePath,
      extracted_text: extractedText,
    }).select('id').single()

    if (error) {
      const msg = error.message || 'Gagal menyimpan materi.'
      if (/relation .* does not exist|schema cache/i.test(msg)) {
        return NextResponse.json({ error: 'Database belum disiapkan. Jalankan supabase/schema.sql di Supabase SQL Editor.' }, { status: 500 })
      }
      if (/row-level security|permission denied/i.test(msg)) {
        return NextResponse.json({ error: 'Izin database ditolak (RLS). Pastikan schema.sql sudah dijalankan lengkap.' }, { status: 500 })
      }
      return NextResponse.json({ error: msg }, { status: 500 })
    }
    return NextResponse.json({ id: data.id })
  } catch (e: any) {
    console.error('POST /api/materials error', e)
    const msg = e?.message || 'Terjadi kesalahan server.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
