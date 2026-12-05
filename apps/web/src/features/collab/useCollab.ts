import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '@/shared/lib/supabase'

export interface CollabPeer {
  userId: string
  name: string
  color: string
  tab: string
}

/**
 * Realtime-канал проекта: presence курсоров и коллег.
 * Патчи модели подключаются после появления RPC save_project_patch.
 */
export function useCollab(projectId: string, userId: string | null): CollabPeer[] {
  const [peers, setPeers] = useState<CollabPeer[]>([])

  useEffect(() => {
    if (!isSupabaseConfigured || !userId) return

    const channel = supabase.channel(`project:${projectId}`, {
      config: { broadcast: { self: false }, presence: { key: userId } },
    })

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<CollabPeer>()
      setPeers(Object.values(state).flatMap((entries) => entries.map((e) => e as unknown as CollabPeer)))
    })

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ userId, name: 'инженер', color: '#FF6B2C', tab: 'panel' })
      }
    })

    return () => {
      setPeers([])
      void supabase.removeChannel(channel)
    }
  }, [projectId, userId])

  return peers
}
