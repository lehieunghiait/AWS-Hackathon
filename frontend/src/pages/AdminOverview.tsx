import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../api'
import AdminNav from '../components/AdminNav'
import Money from '../components/Money'
import { ErrorState, Loading } from '../components/StateMessage'

/** Extra E3.1: revenue, order count and devices running low, all computed by the backend. */
export default function AdminOverview() {
  // Refetched on every visit and invalidated by every order, status and product change.
  const overview = useQuery({ queryKey: ['overview'], queryFn: api.getOverview, refetchOnMount: 'always' })

  return (
    <>
      <AdminNav />
      <div className="page-heading">
        <h1>Overview</h1>
      </div>
      {overview.isPending && <Loading label="Loading overview..." />}
      {overview.isError && <ErrorState message={overview.error.message} onRetry={() => overview.refetch()} />}
      {overview.data && (
        <>
          <div className="overview-stats">
            <section className="panel overview-stat" aria-labelledby="overview-revenue-label">
              <h2 id="overview-revenue-label" className="eyebrow">
                Revenue
              </h2>
              <Money amount={overview.data.revenue} className="overview-value" testId="overview-revenue" />
              <p className="muted small">Every order not cancelled, shipping included.</p>
            </section>
            <section className="panel overview-stat" aria-labelledby="overview-orders-label">
              <h2 id="overview-orders-label" className="eyebrow">
                Orders
              </h2>
              <span className="overview-value mono" data-testid="overview-order-count">
                {overview.data.order_count}
              </span>
              <p className="muted small">{overview.data.order_count === 0 ? 'No orders yet.' : 'All statuses, cancelled included.'}</p>
            </section>
          </div>

          <section className="panel overview-low" aria-labelledby="overview-low-label">
            <h2 id="overview-low-label">Running low</h2>
            <p className="muted small">Devices with {overview.data.low_stock_at_most} or fewer in stock, sold out included.</p>
            {overview.data.low_stock.length === 0 ? (
              <p className="muted" data-testid="overview-low-stock-empty">
                No devices are running low.
              </p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th className="number">Stock</th>
                    <th>
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {overview.data.low_stock.map((product) => (
                    <tr key={product.id} data-testid="overview-low-stock-row" data-product-id={product.id}>
                      <td className="mono">{product.id}</td>
                      <td className="strong">{product.name}</td>
                      <td className="number" data-testid="overview-low-stock-stock">
                        <span className="mono">{product.stock}</span>
                        {product.stock === 0 && <span className="stock-note sold-out"> Sold out</span>}
                      </td>
                      <td>
                        <Link to={`/admin/products/${product.id}/edit`}>Edit</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </>
  )
}
