import type { SupabaseClient } from '@supabase/supabase-js'
import JSZip from 'jszip'
import { randomUUID } from 'crypto'

export type MaterialImageAsset = { path: string; name: string; mime: string }

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp'])
const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])

export function isImageExt(ext: string) {
  return IMAGE_EXTS.has(ext.toLowerCase())
}

export function isImageMime(mime: string) {
  return IMAGE_MIMES.has(mime.toLowerCase())
}

export function extOfName(name: string) {
  const m = (name || '').toLowerCase().match(/.([a-z0-9]+)$/)
  return m ? m[1] : ''
}

export function manifestPath(userId: string, materialId: string) {
  return `${userId}/manifests/${materialId}.json`
}

export async function saveImageManifest(
  supabase: SupabaseClient,
  userId: string,
  materialId: string,
  images: MaterialImageAsset[],
) {
  if (!images.length) return
  const path = manifestPath(userId, materialId)
  const body = JSON.stringify({ version: 1, images })
  const res = await supabase.storage.from('materials').upload(path, Buffer.from(body), {
    contentType: 'application/json',
    upsert: true,
  })
  if (res.error) console.error('saveImageManifest error:', res.error.message)
}

export async function loadImageManifest(
  supabase: SupabaseClient,
  userId: string,
  materialId: string,
): Promise<MaterialImageAsset[]> {
  const path = manifestPath(userId, materialId)
  const dl = await supabase.storage.from('materials').download(path)
  if (dl.error || !dl.data) return []
  try {
    const txt = await dl.data.text()
    const parsed = JSON.parse(txt)
    const images = Array.isArray(parsed?.images) ? parsed.images : []
    return images
      .filter((x: any) => x && typeof x.path === 'string')
      .map((x: any) => ({ path: String(x.path), name: String(x.name || 'gambar'), mime: String(x.mime || guessMime(x.path)) }))
  } catch {
    return []
  }
}

export function guessMime(path: string) {
  const ext = extOfName(path)
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

export async function resolveImageAssetsForMaterial(opts: {
  supabase: SupabaseClient
  userId: string
  materialId: string
  storagePath?: string | null
  fileType?: string | null
  fileName?: string | null
}): Promise<MaterialImageAsset[]> {
  const { supabase, userId, materialId, storagePath, fileType, fileName } = opts
  const manifest = await loadImageManifest(supabase, userId, materialId)
  if (manifest.length > 0) return manifest
  // legacy fallback: single-image material
  const ft = (fileType || '').toLowerCase()
  const ext = ft || extOfName(fileName || storagePath || '')
  if (storagePath && isImageExt(ext)) {
    return [{ path: storagePath, name: fileName || 'gambar', mime: guessMime(storagePath) }]
  }
  return []
}

export async function signedUrlFor(
  supabase: SupabaseClient,
  path: string,
  expiresIn = 60 * 60,
): Promise<string | null> {
  const { data, error } = await supabase.storage.from('materials').createSignedUrl(path, expiresIn)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

export async function downloadAsBase64(
  supabase: SupabaseClient,
  path: string,
): Promise<{ data: string; mime: string } | null> {
  const dl = await supabase.storage.from('materials').download(path)
  if (dl.error || !dl.data) return null
  const buf = Buffer.from(await dl.data.arrayBuffer())
  // cap ~4MB per image to keep request sane
  if (buf.length > 4 * 1024 * 1024) return null
  return { data: buf.toString('base64'), mime: dl.data.type || guessMime(path) }
}



function mimeFromExt(ext: string) {
  const e = ext.toLowerCase()
  if (e === 'png') return 'image/png'
  if (e === 'webp') return 'image/webp'
  if (e === 'gif') return 'image/gif'
  if (e === 'jpg' || e === 'jpeg') return 'image/jpeg'
  return 'application/octet-stream'
}

function isImageName(name: string) {
  return /\.(png|jpe?g|webp|gif)$/i.test(name || '')
}

/**
 * Extract embedded images from PPTX/DOCX (zip) buffers. Stores them to Supabase Storage
 * and returns assets. Best-effort; skips failures.
 */
export async function extractEmbeddedImagesFromBuffer(opts: {
  supabase: SupabaseClient
  userId: string
  materialId: string
  sourceName: string
  buffer: Buffer
  ext: string
  limit?: number
}): Promise<MaterialImageAsset[]> {
  const { supabase, userId, materialId, sourceName, buffer, ext, limit = 8 } = opts
  const lower = ext.toLowerCase()
  if (lower !== 'pptx' && lower !== 'docx') return []
  const out: MaterialImageAsset[] = []
  try {
    const zip = await JSZip.loadAsync(buffer)
    const entries = Object.values(zip.files).filter((f) => !f.dir && isImageName(f.name))
    // prefer ppt/media or word/media, but accept any image
    entries.sort((a, b) => {
      const am = /\/(media|pictures)\//i.test(a.name) ? 0 : 1
      const bm = /\/(media|pictures)\//i.test(b.name) ? 0 : 1
      return am - bm || a.name.localeCompare(b.name)
    })
    for (const entry of entries) {
      if (out.length >= limit) break
      try {
        const bytes = await entry.async('nodebuffer')
        if (!bytes || bytes.length < 1024) continue // skip tiny
        if (bytes.length > 4 * 1024 * 1024) continue
        const nameExt = extOfName(entry.name) || 'png'
        const mime = mimeFromExt(nameExt)
        const safeBase = (sourceName || 'materi').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40)
        const path = `${userId}/${materialId}/${randomUUID()}-${safeBase}-${out.length + 1}.${nameExt}`
        const up = await supabase.storage.from('materials').upload(path, bytes, { contentType: mime, upsert: false })
        if (up.error) {
          console.error('extractEmbeddedImages upload error:', up.error.message)
          continue
        }
        out.push({ path, name: `${sourceName} (gambar ${out.length + 1})`, mime })
      } catch (e: any) {
        console.error('extractEmbeddedImages entry error:', e?.message)
      }
    }
  } catch (e: any) {
    console.error('extractEmbeddedImages error:', e?.message)
  }
  return out
}

/**
 * Ensure we have image assets for a material. Uses manifest; if missing, tries to extract
 * from the original stored PPTX/DOCX file (best effort). Also falls back to single-image material.
 */
export async function ensureImageAssetsForMaterial(opts: {
  supabase: SupabaseClient
  userId: string
  materialId: string
  storagePath?: string | null
  fileType?: string | null
  fileName?: string | null
}): Promise<MaterialImageAsset[]> {
  const existing = await resolveImageAssetsForMaterial(opts)
  if (existing.length > 0) return existing

  const { supabase, userId, materialId, storagePath, fileType, fileName } = opts
  const ft = (fileType || '').toLowerCase()
  const ext = ft || extOfName(fileName || storagePath || '')
  // Only PPTX/DOCX can be unpacked for embedded images here. PDF would need rendering.
  if ((ext === 'pptx' || ext === 'docx') && storagePath) {
    try {
      const dl = await supabase.storage.from('materials').download(storagePath)
      if (!dl.error && dl.data) {
        const buf = Buffer.from(await dl.data.arrayBuffer())
        // guard size
        if (buf.length <= 12 * 1024 * 1024) {
          const extracted = await extractEmbeddedImagesFromBuffer({
            supabase, userId, materialId, sourceName: fileName || `materi.${ext}`, buffer: buf, ext, limit: 8,
          })
          if (extracted.length > 0) {
            await saveImageManifest(supabase, userId, materialId, extracted)
            return extracted
          }
        }
      }
    } catch (e: any) {
      console.error('ensureImageAssetsForMaterial extract error:', e?.message)
    }
  }
  return []
}
export async function resolveQuestionImageUrls(
  supabase: SupabaseClient,
  questions: any[],
): Promise<any[]> {
  return Promise.all(
    (questions || []).map(async (q) => {
      if (!q || typeof q !== 'object') return q
      if (q.image_url && typeof q.image_url === 'string') return q
      const p = q.image_storage_path
      if (typeof p === 'string' && p) {
        const url = await signedUrlFor(supabase, p)
        if (url) return { ...q, image_url: url }
      }
      return q
    }),
  )
}


export function sanitizeSvg(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const svg = raw.trim()
  if (!svg) return undefined
  const lower = svg.toLowerCase()
  if (!lower.includes('<svg') || lower.includes('<script') || lower.includes('foreignobject') || /\son\w+\s*=/.test(lower) || /javascript:/.test(lower) || /<iframe|<embed|<object/.test(lower)) {
    return undefined
  }
  if (svg.length > 30000) return undefined
  return svg
}
