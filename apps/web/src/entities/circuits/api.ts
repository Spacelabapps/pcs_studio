import type { CircuitRow } from '@nocturne/schema'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export async function fetchCircuits(projectId: string): Promise<CircuitRow[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase.from('circuits').select('*').eq('project_id', projectId)
  if (error) throw error
  return data ?? []
}

export async function updateCircuitProtection(id: string, breakerA: number, cableMm2: number): Promise<void> {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.from('circuits').update({ breaker_a: breakerA, cable_mm2: cableMm2 }).eq('id', id)
  if (error) throw error
}
