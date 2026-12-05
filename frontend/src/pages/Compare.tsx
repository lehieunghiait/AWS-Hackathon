import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { categoryLabel, gradeMeaning, hasBattery } from '../catalog'
import { useCompare } from '../compare'
import { MAX_COMPARE } from '../compareList'
import BatteryInfo from '../components/BatteryInfo'
import GradeBadge from '../components/GradeBadge'
import Money from '../components/Money'
import ProductPhoto from '../components/ProductPhoto'
import { EmptyState, ErrorState, Loading } from '../components/StateMessage'
import type { Product } from '../types'

/** Battery cell: accessories never show a value; a device without a recorded value says so instead of guessing. */
export function batteryText(product: Product): string | null {
  if (!hasBattery(product.category)) return 'No battery (accessory)'
  if (product.battery === null) return 'Not recorded'
  return null // shown as the battery meter with its percentage
}

function DevicePicker({ products, label, onPick, testId }: { products: Product[]; label: string; onPick: (id: string) => void; testId: string }) {
  if (products.length === 0) return null
  return (
    <label className="field compare-picker">
      <span>{label}</span>
      <select
        value=""
        onChange={(event) => {
          if (event.target.value) onPick(event.target.value)
        }}
        data-testid={testId}
      >
        <option value="">Choose a device...</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>
            {product.name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Extra E4: two devices side by side, with values from the current product API. */
export default function Compare() {
  const products = useQuery({ queryKey: ['products'], queryFn: api.getProducts, refetchOnMount: 'always' })
  const compare = useCompare()
  // A set of ids, so running the effect twice (React StrictMode) never counts a device twice.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set())

  // Products the store no longer lists (deleted, or gone after a seed reset) leave the comparison, with a notice.
  const listed = products.data
  useEffect(() => {
    if (!listed || products.isFetching) return
    const missing = compare.ids.filter((id) => !listed.some((product) => product.id === id))
    if (missing.length > 0) {
      setRemoved((before) => new Set([...before, ...missing]))
      compare.dispatch({ type: 'keepOnly', productIds: listed.map((product) => product.id) })
    }
  }, [listed, products.isFetching, compare])

  const heading = (
    <div className="page-heading">
      <h1>Compare devices</h1>
      <Link to="/" className="back-link">
        ← Back to the store
      </Link>
    </div>
  )
  if (products.isPending)
    return (
      <>
        {heading}
        <Loading label="Loading devices..." />
      </>
    )
  if (products.isError)
    return (
      <>
        {heading}
        <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
      </>
    )

  const all = products.data
  const picked = compare.ids.map((id) => all.find((product) => product.id === id)).filter((product) => product !== undefined)
  const others = all.filter((product) => !compare.has(product.id))

  return (
    <>
      {heading}
      {removed.size > 0 && (
        <p className="notice" role="status" data-testid="compare-removed-notice">
          {removed.size === 1
            ? 'A device you picked is no longer in the store, so it was taken out of the comparison.'
            : `${removed.size} devices you picked are no longer in the store, so they were taken out of the comparison.`}
        </p>
      )}

      {picked.length === 0 ? (
        <EmptyState>
          <p data-testid="compare-empty">Pick two devices to see them side by side.</p>
          <DevicePicker products={others} label="First device" onPick={(id) => compare.dispatch({ type: 'add', productId: id })} testId="compare-add-select" />
          <p>
            <Link to="/">Browse the store</Link>
          </p>
        </EmptyState>
      ) : (
        <div className="panel table-panel compare-panel">
          <table className="compare-table" data-testid="compare-table">
            <caption className="visually-hidden">Side-by-side comparison of the devices you picked</caption>
            <thead>
              <tr>
                <td />
                {picked.map((product) => (
                  <th key={product.id} scope="col" data-testid="compare-column" data-product-id={product.id}>
                    <ProductPhoto image={product.image} name={product.name} dimmed={product.stock <= 0} />
                    <Link to={`/products/${product.id}`} className="compare-name" data-testid="compare-name">
                      {product.name}
                    </Link>
                  </th>
                ))}
                {picked.length < MAX_COMPARE && (
                  <th scope="col" className="compare-slot" data-testid="compare-empty-slot">
                    <p className="muted">Add one more device to compare side by side.</p>
                    <DevicePicker products={others} label="Second device" onPick={(id) => compare.dispatch({ type: 'add', productId: id })} testId="compare-add-select" />
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Category</th>
                {picked.map((product) => (
                  <td key={product.id} data-testid="compare-category">
                    {categoryLabel(product.category)}
                  </td>
                ))}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
              <tr>
                <th scope="row">Price</th>
                {picked.map((product) => (
                  <td key={product.id}>
                    <Money amount={product.price} className="price" testId="compare-price" />
                  </td>
                ))}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
              <tr>
                <th scope="row">Condition</th>
                {picked.map((product) => (
                  <td key={product.id} data-testid="compare-grade">
                    <GradeBadge grade={product.grade} />
                    <div className="muted small">
                      Grade {product.grade} means {gradeMeaning(product.grade).toLowerCase()}.
                    </div>
                  </td>
                ))}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
              <tr>
                <th scope="row">Battery health</th>
                {picked.map((product) => {
                  const text = batteryText(product)
                  return (
                    <td key={product.id} data-testid="compare-battery">
                      {text === null ? <BatteryInfo battery={product.battery} /> : <span className="muted">{text}</span>}
                    </td>
                  )
                })}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
              <tr>
                <th scope="row">Stock</th>
                {picked.map((product) => (
                  <td key={product.id} data-testid="compare-stock" className={product.stock <= 0 ? 'stock-line sold-out' : undefined}>
                    {product.stock <= 0 ? 'Sold out' : `${product.stock} in stock`}
                  </td>
                ))}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
              <tr>
                <th scope="row">
                  <span className="visually-hidden">Actions</span>
                </th>
                {picked.map((product) => (
                  <td key={product.id}>
                    <div className="compare-actions">
                      <Link to={`/products/${product.id}`} className="button primary small-button" data-testid="compare-detail-link">
                        View details
                      </Link>
                      <button
                        type="button"
                        className="button secondary small-button"
                        onClick={() => compare.dispatch({ type: 'remove', productId: product.id })}
                        data-testid="compare-remove-button"
                        aria-label={`Remove ${product.name} from the comparison`}
                      >
                        Remove
                      </button>
                      <DevicePicker
                        products={others}
                        label="Replace with"
                        onPick={(id) => compare.dispatch({ type: 'replace', productId: product.id, withId: id })}
                        testId="compare-replace-select"
                      />
                    </div>
                  </td>
                ))}
                {picked.length < MAX_COMPARE && <td />}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
