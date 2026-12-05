import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import AdminNav from '../components/AdminNav'
import Money from '../components/Money'
import { EmptyState, ErrorState, Loading } from '../components/StateMessage'
import StatusBadge from '../components/StatusBadge'

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export default function AdminOrders() {
  const orders = useQuery({ queryKey: ['orders'], queryFn: api.getOrders })

  return (
    <>
      <AdminNav />
      <div className="page-heading">
        <h1>Orders</h1>
        <span className="muted">Newest first</span>
      </div>
      {orders.isPending && <Loading label="Loading orders..." />}
      {orders.isError && <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />}
      {orders.data && orders.data.length === 0 && <EmptyState>No orders yet.</EmptyState>}
      {orders.data && orders.data.length > 0 && (
        <div className="panel table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order code</th>
                <th>Created</th>
                <th>Customer</th>
                <th>Items</th>
                <th className="number">Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.data.map((order) => (
                <tr key={order.code} data-testid="admin-order-row">
                  <td className="mono strong" data-testid="admin-order-code">
                    {order.code}
                  </td>
                  <td>{dateTime.format(new Date(order.created_at))}</td>
                  <td>
                    <div className="strong" data-testid="admin-order-customer">
                      {order.customer_name}
                    </div>
                    <div className="muted small">
                      {order.phone} · {order.email}
                    </div>
                  </td>
                  <td>
                    {order.lines.map((line) => (
                      <div key={line.product_id} className="small">
                        {line.product_name} × {line.quantity}
                      </div>
                    ))}
                  </td>
                  <td className="number">
                    <Money amount={order.total} testId="admin-order-total" />
                  </td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
