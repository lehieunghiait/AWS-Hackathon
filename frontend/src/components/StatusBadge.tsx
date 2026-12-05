import type { OrderStatus } from '../types'

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`status-badge status-${status.toLowerCase()}`} data-testid="status-badge">
      {status}
    </span>
  )
}
