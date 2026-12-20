import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractFromBuffer, extOf, supportedExt } from '@/lib/extract'
import { ocrImage, friendlyAiError } from '@/lib/ai/provider'
import { randomUUID } from 'crypto'
import { saveImageManifest, isImageExt, guessMime, type MaterialImageAsset, extractEmbeddedImagesFromBuffer } from '@/lib/materialImages'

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
    const files = form.getAll('file').filter((v): v is File => v instanceof File && v.size > 0)
    const pasted = (form.get('text') as string | null) || ''
    const titleInput = ((form.get('title') as string | null) || '').trim()

    if (files.length === 0 && !pasted.trim()) {
      return NextResponse.json({ error: 'Pilih file atau tempel teks materi.' }, { status: 400 })
    }

    const maxFileSize = 10 * 1024 * 1024
    for (const file of files) {
      const ext = extOf(file.name)
      if (!supportedExt(ext)) {
        return NextResponse.json({ error: `Format .${ext || 'ini'} (${file.name}) belum didukung. Gunakan PDF, PPTX, DOCX, TXT, MD, CSV, atau gambar.` }, { status: 400 })
      }
      if (file.size > maxFileSize) {
        return NextResponse.json({ error: `Ukuran file "${file.name}" melebihi 10 MB.` }, { status: 400 })
      }
    }

    const textParts: string[] = []
    const names: string[] = []
    let lastStoragePath: string | null = null
    const imageAssets: MaterialImageAsset[] = []
    const sourceFiles: { name: string; ext: string; buffer: Buffer; storagePath: string | null }[] = []

    for (const file of files) {
      names.push(file.name)

      const bytes = Buffer.from(await file.arrayBuffer())
      const ext = extOf(file.name)

      // upload to storage (best effort; continue even if bucket missing? no, better report)
      const path = `${user.id}/${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      const up = await supabase.storage.from('materials').upload(path, bytes, {
        contentType: file.type || undefined,
        upsert: false,
      })
      let thisPath: string | null = null
      if (up.error) {
        console.error('Storage upload error:', up.error.message)
        if (up.error.message.toLowerCase().includes('bucket') || up.error.message.toLowerCase().includes('not found')) {
          return NextResponse.json({ error: `Gagal upload ke Storage: ${up.error.message}. Pastikan bucket "materials" sudah dibuat (lihat supabase/schema.sql).` }, { status: 500 })
        }
        // otherwise continue without storage path
      } else {
        thisPath = path
        lastStoragePath = path
        if (isImageExt(ext)) {
          imageAssets.push({ path, name: file.name, mime: file.type || guessMime(path) })
        }
      }
      sourceFiles.push({ name: file.name, ext, buffer: bytes, storagePath: thisPath })

      const extracted = await extractFromBuffer(bytes, file.name, file.type)
      let part = ''
      if (extracted.kind === 'image') {
        try {
          part = await ocrImage(extracted.imageBase64!, extracted.mime || 'image/png')
        } catch (e: any) {
          return NextResponse.json({ error: `Gagal membaca teks dari gambar "${file.name}": ${friendlyAiError(e)}` }, { status: 500 })
        }
      } else {
        part = extracted.text
      }
      part = (part || '').trim()
      if (part) {
        textParts.push(files.length > 1 ? `=== ${file.name} ===\n${part}` : part)
      }
    }

    if (pasted.trim()) {
      textParts.push(files.length > 0 ? `=== Catatan tambahan ===\n${pasted.trim()}` : pasted.trim())
    }

    let extractedText = textParts.join('\n\n').trim()
    if (!extractedText) {
      return NextResponse.json({ error: 'Tidak ada teks yang bisa diekstrak dari materi ini. Coba file lain atau tempel teks catatan.' }, { status: 400 })
    }

    // cap length for prompts/storage sanity
    const maxChars = 60000
    if (extractedText.length > maxChars) {
      extractedText = extractedText.slice(0, maxChars) + '\n\n[Materi dipotong karena terlalu panjang.]'
    }

    const isPackage = files.length > 1
    const firstName = names[0] || null
    const fileName = isPackage
      ? (names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3} lainnya` : ''))
      : (firstName || (pasted.trim() ? 'catatan.txt' : null))

    const fileType = isPackage
      ? 'paket'
      : (files[0] ? (extOf(files[0].name) || 'file') : 'text')

    const defaultTitle = isPackage
      ? `Paket materi (${files.length} file)`
      : (firstName ? firstName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() : 'Materi tanpa judul')
    const title = titleInput || defaultTitle

    const { data, error } = await supabase.from('materials').insert({
      user_id: user.id,
      title,
      file_name: fileName,
      file_type: fileType,
      storage_path: lastStoragePath,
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

    // Best-effort: extract embedded images from PPTX/DOCX so quiz can reference them.
    for (const sf of sourceFiles) {
      if (imageAssets.length >= 8) break
      if (sf.ext !== 'pptx' && sf.ext !== 'docx') continue
      try {
        const embedded = await extractEmbeddedImagesFromBuffer({
          supabase, userId: user.id, materialId: data.id, sourceName: sf.name, buffer: sf.buffer, ext: sf.ext, limit: Math.max(0, 8 - imageAssets.length),
        })
        imageAssets.push(...embedded)
      } catch (e: any) {
        console.error('embedded image extract failed:', sf.name, e?.message)
      }
    }

    if (imageAssets.length > 0) {
      await saveImageManifest(supabase, user.id, data.id, imageAssets)
    }

    return NextResponse.json({ id: data.id, files: files.length })
  } catch (e: any) {
    console.error('POST /api/materials error', e)
    const msg = e?.message || 'Terjadi kesalahan server.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
