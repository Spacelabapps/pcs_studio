import type { ReactNode } from 'react'

export interface KpiProps {
  label: string
  value: ReactNode
  hint?: ReactNode
}

export function Kpi({ label, value, hint }: KpiProps) {
  return (
    <div className="kpi">
      <i>{label}</i>
      <b className="mono">{value}</b>
      {hint != null && <span>{hint}</span>}
    </div>
  )
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <div className="kpis">{children}</div>
}
