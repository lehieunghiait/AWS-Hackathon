import { gradeMeaning } from '../catalog'
import type { Grade } from '../types'

/** Condition grade with its meaning; each grade has its own brand color. */
export default function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <span className={`grade-badge grade-${grade.toLowerCase()}`} data-testid="grade-badge" title={`Grade ${grade}: ${gradeMeaning(grade)}`}>
      <span className="grade-code">{grade}</span>
      <span>{gradeMeaning(grade)}</span>
    </span>
  )
}
