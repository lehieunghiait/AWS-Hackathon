import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { api, ApiError } from '../api'
import Money from '../components/Money'
import OrderTotals from '../components/OrderTotals'
import { ErrorState, Loading } from '../components/StateMessage'

export default function Confirmation() {
  const { code = '' } = useParams()
  const order = useQuery({ queryKey: ['order', code], queryFn: () => api.getOrder(code) })

  if (order.isPending) return <Loading label="Loading your order..." />
  if (order.isError) {
    if (order.error instanceof ApiError && order.error.status === 404) {
      return (
        <div className="panel state-message">
          <p>This order was not found.</p>
          <Link to="/">Back to the store</Link>
        </div>
      )
    }
    return <ErrorState message={order.error.message} onRetry={() => order.refetch()} />
  }

  const data = order.data
  return (
    <div className="panel confirmation">
      <p className="eyebrow">Order placed</p>
      <h1>Thank you, {data.customer_name}</h1>
      <p>
        Your order code is{' '}
        <strong className="order-code mono" data-testid="confirmation-order-code">
          {data.code}
        </strong>
        . Keep it to refer to your order.
      </p>
      <ul className="summary-lines">
        {data.lines.map((line) => (
          <li key={line.product_id}>
            <span>
              {line.product_name} <span className="muted">× {line.quantity}</span>
            </span>
            <Money amount={line.line_total} />
          </li>
        ))}
      </ul>
      <OrderTotals subtotal={data.subtotal} shippingFee={data.shipping_fee} total={data.total} testIdPrefix="confirmation" />
      <p className="muted">
        Status: {data.status}. Delivery to {data.address}. Contact: {data.phone}, {data.email}.
      </p>
      <p className="muted">
        You can check the status later with your phone number on the <Link to="/order-lookup">Order lookup</Link> page.
      </p>
      <Link to="/" className="button primary">
        Continue shopping
      </Link>
    </div>
  )
}
