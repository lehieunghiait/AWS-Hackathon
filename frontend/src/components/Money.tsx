import { formatVnd } from '../money'

export default function Money({ amount, className = '', testId }: { amount: number; className?: string; testId?: string }) {
  return (
    <span className={`money ${className}`.trim()} data-testid={testId}>
      {formatVnd(amount)}
    </span>
  )
}
