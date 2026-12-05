import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { api } from '../api'
import { ErrorState, Loading } from '../components/StateMessage'

// Links may contain one level of parentheses, as in "AirPods_Pro_(2nd_generation).jpg".
const INLINE = /\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)|`([^`]+)`/g

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0
    if (index > last) parts.push(text.slice(last, index))
    parts.push(
      match[1] ? (
        <a key={index} href={match[2]} target="_blank" rel="noreferrer">
          {match[1]}
        </a>
      ) : (
        <code key={index}>{match[3]}</code>
      ),
    )
    last = index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

function cells(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())
}

/** Shows seed/images/CREDITS.md: the intro text and the table of photo authors and licenses. */
export default function Credits() {
  const credits = useQuery({ queryKey: ['credits'], queryFn: api.getCredits })

  if (credits.isPending) return <Loading />
  if (credits.isError) return <ErrorState message={credits.error.message} onRetry={() => credits.refetch()} />

  const lines = credits.data.markdown.split('\n')
  const intro = lines.filter((line) => line.trim() && !line.startsWith('#') && !line.startsWith('|'))
  const tableLines = lines.filter((line) => line.startsWith('|'))
  const [header, , ...rows] = tableLines

  return (
    <div className="panel">
      <h1>Photo credits</h1>
      {intro.map((line) => (
        <p key={line} className="muted">
          {renderInline(line)}
        </p>
      ))}
      {header && (
        <table className="data-table">
          <thead>
            <tr>
              {cells(header).map((cell) => (
                <th key={cell}>{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                {cells(row).map((cell, index) => (
                  <td key={index}>{renderInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
