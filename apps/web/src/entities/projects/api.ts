import type { Json, ProjectRow } from '@nocturne/schema'
import type { ProjectSnapshot } from '@/features/project/persist'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export async function fetchProjects(): Promise<ProjectRow[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function fetchProject(id: string): Promise<ProjectRow | null> {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase.from('projects').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function renameProject(id: string, name: string): Promise<void> {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.from('projects').update({ name }).eq('id', id)
  if (error) throw error
}

/** Сохраняет снапшот модели через RPC с проверкой ревизии (публичная обёртка core). */
export async function saveProjectSnapshot(id: string, snapshot: ProjectSnapshot): Promise<number> {
  if (!isSupabaseConfigured) return snapshot.revision

  const { data, error } = await supabase.rpc('save_project_snapshot', {
    p_project: id,
    p_base_revision: snapshot.revision,
    p_params: snapshot.params as unknown as Json,
    p_layout: snapshot.layout as unknown as Json,
  })

  if (error === null) {
    return typeof data === 'number' ? data : snapshot.revision + 1
  }

  // База без миграций 0007/0009: деградируем до прямого UPDATE через public.projects.
  if (error.code !== 'PGRST202') throw error

  const nextRevision = snapshot.revision + 1
  const { data: updated, error: updateError } = await supabase
    .from('projects')
    .update({
      name: snapshot.name,
      object_type: snapshot.objectType,
      params: snapshot.params as unknown as Json,
      layout: snapshot.layout as unknown as Json,
      core_version: snapshot.coreVersion,
      revision: nextRevision,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('revision')
    .maybeSingle()
  if (updateError) throw updateError
  return updated?.revision ?? nextRevision
}

/** Организация для нового проекта: env override или первая доступная по RLS. */
export async function fetchPrimaryOrgId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null
  const configured = import.meta.env.VITE_DEFAULT_ORG_ID
  if (typeof configured === 'string' && configured.length > 0) return configured
  const { data, error } = await supabase.from('organizations').select('id').limit(1).maybeSingle()
  if (error) return null
  return data?.id ?? null
}

/** Создаёт проект в БД; без организации возвращает null (локальный черновик). */
export async function createProject(name: string, snapshot: ProjectSnapshot): Promise<ProjectRow | null> {
  if (!isSupabaseConfigured) return null
  const orgId = await fetchPrimaryOrgId()
  if (orgId === null) return null
  const { data, error } = await supabase
    .from('projects')
    .insert({
      org_id: orgId,
      name,
      object_type: snapshot.objectType,
      params: snapshot.params as unknown as Json,
      layout: snapshot.layout as unknown as Json,
      core_version: snapshot.coreVersion,
      revision: snapshot.revision,
      status: 'draft',
    })
    .select('*')
    .maybeSingle()
  if (error) throw error
  return data
}
