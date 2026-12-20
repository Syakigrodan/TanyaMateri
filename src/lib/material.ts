import { createClient } from '@/lib/supabase/server'

export async function getOwnedMaterial(materialId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' as const, status: 401 as const }
  const { data: material, error } = await supabase
    .from('materials')
    .select('id,title,extracted_text,user_id,file_type,file_name,storage_path')
    .eq('id', materialId)
    .single()
  if (error || !material) return { error: 'Materi tidak ditemukan.' as const, status: 404 as const }
  return { supabase, user, material }
}

export function clampMaterialText(text: string, max = 18000) {
  const t = (text || '').trim()
  if (t.length <= max) return t
  return t.slice(0, max) + '\n\n[Materi dipotong untuk pemrosesan AI.]'
}
