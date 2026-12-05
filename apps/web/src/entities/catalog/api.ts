import type { CatalogSkuRow } from '@nocturne/schema'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export async function fetchCatalog(kind?: string): Promise<CatalogSkuRow[]> {
  if (!isSupabaseConfigured) return []
  let query = supabase.from('catalog_skus').select('*').eq('is_active', true)
  if (kind !== undefined) query = query.eq('kind', kind)
  const { data, error } = await query.order('name')
  if (error) throw error
  return data ?? []
}

export async function searchCatalog(term: string): Promise<CatalogSkuRow[]> {
  if (!isSupabaseConfigured || term.trim() === '') return []
  const { data, error } = await supabase
    .from('catalog_skus')
    .select('*')
    .eq('is_active', true)
    .or(`name.ilike.%${term}%,article.ilike.%${term}%`)
    .limit(50)
  if (error) throw error
  return data ?? []
}
