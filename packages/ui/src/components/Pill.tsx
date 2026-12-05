import type { ReactNode } from 'react'

export type PillTone = 'ok' | 'warn' | 'err'

export function Pill({ tone = 'ok', children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span className={tone === 'ok' ? 'pill' : `pill ${tone}`}>
      <i />
      {children}
    </span>
  )
}
