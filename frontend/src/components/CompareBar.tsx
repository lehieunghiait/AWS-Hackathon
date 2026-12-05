import { Link } from 'react-router'
import { useCompare } from '../compare'
import { MAX_COMPARE } from '../compareList'
import type { Product } from '../types'

/** Extra E4: shows what is picked for comparison on the store page. Hidden while nothing is picked. */
export default function CompareBar({ products }: { products: Product[] }) {
  const compare = useCompare()
  const picked = compare.ids.map((id) => products.find((product) => product.id === id)).filter((product) => product !== undefined)
  if (picked.length === 0) return null

  return (
    <section className="compare-bar panel" aria-label="Compare devices" data-testid="compare-bar">
      <p className="compare-bar-text">
        <span className="strong">
          Compare {picked.length} of {MAX_COMPARE}:
        </span>{' '}
        <span data-testid="compare-bar-names">{picked.map((product) => product.name).join(' and ')}</span>
        {picked.length < MAX_COMPARE && <span className="muted"> · choose one more device</span>}
      </p>
      <div className="compare-bar-actions">
        <button type="button" className="button secondary small-button" onClick={() => compare.dispatch({ type: 'clear' })} data-testid="compare-bar-clear">
          Clear
        </button>
        <Link to="/compare" className="button primary small-button" data-testid="compare-bar-link">
          {picked.length < MAX_COMPARE ? 'Open compare' : 'Compare now'}
        </Link>
      </div>
    </section>
  )
}
