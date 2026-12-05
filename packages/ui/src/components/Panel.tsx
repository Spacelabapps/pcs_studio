import type { ReactNode } from 'react'

export interface PanelProps {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
}

export function Panel({ title, subtitle, actions, children, className }: PanelProps) {
  return (
    <section className={['panel', className].filter(Boolean).join(' ')}>
      <header className="ph">
        <b>{title}</b>
        {subtitle != null && <span>{subtitle}</span>}
        {actions != null && <div className="acts">{actions}</div>}
      </header>
      <div className="pb">{children}</div>
    </section>
  )
}
