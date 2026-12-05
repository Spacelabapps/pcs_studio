import type { ReactNode } from 'react'

export interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="empty">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 10h18" />
      </svg>
      <b>{title}</b>
      {description !== undefined && <span>{description}</span>}
      {action !== undefined && (
        <div className="acts" style={{ justifyContent: 'center', marginTop: 10 }}>
          {action}
        </div>
      )}
    </div>
  )
}
