import type { ProjectDeviceRow } from '@nocturne/schema'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export type DeviceStateValue = 'on' | 'off' | 'tripped'

export async function fetchDevices(projectId: string): Promise<ProjectDeviceRow[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('project_devices')
    .select('*')
    .eq('project_id', projectId)
    .order('rail_index')
    .order('slot_index')
  if (error) throw error
  return data ?? []
}

export async function updateDeviceState(id: string, state: DeviceStateValue): Promise<void> {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.from('project_devices').update({ state }).eq('id', id)
  if (error) throw error
}
