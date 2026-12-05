import type { ReactNode } from 'react'

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <p className="state-message muted" role="status">
      {label}
    </p>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-message error panel" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="state-message panel muted">{children}</div>
}
