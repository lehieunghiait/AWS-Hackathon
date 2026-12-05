import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { api } from '../api'
import Money from '../components/Money'
import { EmptyState, ErrorState, Loading } from '../components/StateMessage'
import StatusBadge from '../components/StatusBadge'
import { normalizePhone } from '../customerRules'

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** Extra E2.3: a customer enters the phone number used at checkout and sees those orders and their status. */
export default function OrderLookup() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ phone: string }>({ defaultValues: { phone: '' } })
  const search = useMutation({ mutationFn: (phone: string) => api.lookupOrders(phone) })

  const onSubmit = handleSubmit(({ phone }) => search.mutate(normalizePhone(phone)!))
  const error = errors.phone?.message

  return (
    <div className="lookup">
      <h1>Order lookup</h1>
      <p className="muted">Enter the phone number you used at checkout. Only the order code, date, items, total and status are shown.</p>
      <form className="panel lookup-form" onSubmit={onSubmit} noValidate aria-label="Order lookup">
        <div className={`field grow ${error ? 'has-error' : ''}`.trim()}>
          <label htmlFor="lookup-phone">Phone number</label>
          <input
            id="lookup-phone"
            type="tel"
            placeholder="0901234567"
            autoComplete="tel"
            aria-invalid={error ? true : undefined}
            data-testid="lookup-phone-input"
            {...register('phone', {
              validate: (value) =>
                value.trim() === '' ? 'Enter your phone number' : normalizePhone(value) ? true : 'Enter a 10-digit phone number starting with 0',
            })}
          />
          {error && (
            <span className="field-error" data-testid="lookup-phone-error">
              {error}
            </span>
          )}
        </div>
        <button type="submit" className="button primary" disabled={search.isPending} data-testid="lookup-submit-button">
          {search.isPending ? 'Looking up...' : 'Find my orders'}
        </button>
      </form>

      {search.isPending && <Loading label="Looking up your orders..." />}
      {search.isError && <ErrorState message={search.error.message} onRetry={() => search.variables && search.mutate(search.variables)} />}
      {search.isSuccess && search.data.length === 0 && (
        <div data-testid="lookup-empty">
          <EmptyState>No orders found for {search.variables}.</EmptyState>
        </div>
      )}
      {search.isSuccess && search.data.length > 0 && (
        <div className="panel table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order code</th>
                <th>Placed</th>
                <th className="number">Items</th>
                <th className="number">Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {search.data.map((order) => (
                <tr key={order.code} data-testid="lookup-result-row">
                  <td className="mono strong" data-testid="lookup-order-code">
                    {order.code}
                  </td>
                  <td>{dateTime.format(new Date(order.created_at))}</td>
                  <td className="number mono">{order.items}</td>
                  <td className="number">
                    <Money amount={order.total} />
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
    </div>
  )
}
