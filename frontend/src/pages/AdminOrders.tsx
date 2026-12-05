import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api'
import AdminNav from '../components/AdminNav'
import Money from '../components/Money'
import { EmptyState, ErrorState, Loading } from '../components/StateMessage'
import StatusBadge from '../components/StatusBadge'
import type { OrderStatus } from '../types'

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** Button text for a move allowed by the backend's transition policy (Extra E2.1). */
export const STATUS_ACTIONS: Record<OrderStatus, string> = {
  New: 'Mark as new',
  Shipping: 'Mark as shipping',
  Completed: 'Mark as completed',
  Cancelled: 'Cancel order',
}

export default function AdminOrders() {
  const queryClient = useQueryClient()
  const orders = useQuery({ queryKey: ['orders'], queryFn: api.getOrders })
  const [confirming, setConfirming] = useState<string | null>(null)
  const change = useMutation({
    mutationFn: ({ code, status }: { code: string; status: OrderStatus }) => api.changeOrderStatus(code, status),
    onSuccess: (order) => {
      setConfirming(null)
      queryClient.setQueryData(['order', order.code], order)
      // A cancellation puts items back in stock, so product data is refreshed as well.
      for (const key of ['orders', 'products', 'product', 'quote', 'overview']) queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: () => {
      setConfirming(null)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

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
              {orders.data.map((order) => {
                const rowError = change.isError && change.variables?.code === order.code ? change.error.message : null
                return (
                  <tr key={order.code} data-testid="admin-order-row" data-order-code={order.code}>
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
                    <td className="status-cell">
                      <StatusBadge status={order.status} />
                      {order.next_statuses.length === 0 ? (
                        <span className="muted small"> Final</span>
                      ) : confirming === order.code ? (
                        <div className="status-actions" role="group" aria-label={`Confirm cancelling ${order.code}`}>
                          <span className="small">Cancel {order.code}? Its items go back in stock.</span>
                          <button
                            type="button"
                            className="button danger small-button"
                            disabled={change.isPending}
                            onClick={() => change.mutate({ code: order.code, status: 'Cancelled' })}
                            data-testid="admin-order-confirm-cancel"
                          >
                            Yes, cancel
                          </button>
                          <button type="button" className="button secondary small-button" onClick={() => setConfirming(null)} data-testid="admin-order-keep">
                            Keep order
                          </button>
                        </div>
                      ) : (
                        <div className="status-actions">
                          {order.next_statuses.map((next) => (
                            <button
                              key={next}
                              type="button"
                              className={`button small-button ${next === 'Cancelled' ? 'danger-soft' : 'secondary'}`}
                              disabled={change.isPending}
                              onClick={() => (next === 'Cancelled' ? setConfirming(order.code) : change.mutate({ code: order.code, status: next }))}
                              data-testid={`admin-order-status-${next.toLowerCase()}`}
                            >
                              {STATUS_ACTIONS[next]}
                            </button>
                          ))}
                        </div>
                      )}
                      {rowError && (
                        <span className="field-error" role="alert">
                          {rowError}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
