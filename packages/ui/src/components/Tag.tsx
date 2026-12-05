import type { ReactNode } from 'react'

export type TagTone = 'default' | 'or' | 'ok' | 'warn' | 'err' | 'info'

export function Tag({ tone = 'default', children }: { tone?: TagTone; children: ReactNode }) {
  return <span className={tone === 'default' ? 'tag' : `tag ${tone}`}>{children}</span>
}
