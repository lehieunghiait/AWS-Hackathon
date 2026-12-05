import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { api, ApiError, type CustomerInput } from '../api'
import { useCart } from '../cart'
import Money from '../components/Money'
import OrderTotals from '../components/OrderTotals'
import { EmptyState } from '../components/StateMessage'
import { customerFieldError } from '../customerRules'
import { useQuote } from '../useQuote'

const FIELDS: { name: keyof CustomerInput; label: string; type: string; autoComplete: string; placeholder?: string }[] = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel', placeholder: '0901234567' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'name@domain.com' },
  { name: 'address', label: 'Delivery address', type: 'textarea', autoComplete: 'street-address' },
]

export default function Checkout() {
  const cart = useCart()
  const quote = useQuote()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CustomerInput>({ defaultValues: { name: '', phone: '', email: '', address: '' } })

  const placeOrder = useMutation({
    mutationFn: api.createOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(['order', order.code], order)
      for (const key of ['products', 'product', 'orders', 'quote', 'overview']) queryClient.invalidateQueries({ queryKey: [key] })
      cart.dispatch({ type: 'clear' })
      navigate(`/orders/${order.code}`, { replace: true })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fields)) {
          if (FIELDS.some((item) => item.name === field)) setError(field as keyof CustomerInput, { message })
        }
        if (error.status === 409) queryClient.invalidateQueries({ queryKey: ['quote'] })
      }
    },
  })

  if (placeOrder.isSuccess) return null
  if (cart.lines.length === 0) {
    return (
      <EmptyState>
        <h1>Your cart is empty</h1>
        <p>
          <Link to="/">Browse the devices</Link>
        </p>
      </EmptyState>
    )
  }

  const onSubmit = handleSubmit((customer) =>
    placeOrder.mutate({ customer, items: cart.lines.map((line) => ({ product_id: line.product_id, quantity: line.quantity })) }),
  )
  const formError = placeOrder.error && !(placeOrder.error instanceof ApiError && placeOrder.error.status === 422) ? placeOrder.error : null

  return (
    <>
      <h1>Checkout</h1>
      <div className="checkout-layout">
        <form className="panel checkout-form" onSubmit={onSubmit} noValidate aria-label="Customer details">
          <h2>Your details</h2>
          <p className="muted">All four fields are required. There is no online payment.</p>
          {formError && (
            <p className="notice error" role="alert" data-testid="checkout-form-error">
              {formError.message} <Link to="/cart">Review your cart</Link>
            </p>
          )}
          {FIELDS.map((field) => {
            const error = errors[field.name]?.message
            const props = {
              ...register(field.name, { validate: (value: string) => customerFieldError(field.name, value) ?? true }),
              placeholder: field.placeholder,
              id: `checkout-${field.name}`,
              autoComplete: field.autoComplete,
              'aria-invalid': error ? true : undefined,
              'aria-describedby': error ? `checkout-${field.name}-error` : undefined,
              'data-testid': `checkout-${field.name}-input`,
            }
            return (
              <div key={field.name} className={`field ${error ? 'has-error' : ''}`.trim()}>
                <label htmlFor={`checkout-${field.name}`}>{field.label}</label>
                {field.type === 'textarea' ? <textarea rows={3} {...props} /> : <input type={field.type} {...props} />}
                {error && (
                  <span className="field-error" id={`checkout-${field.name}-error`} data-testid={`checkout-${field.name}-error`}>
                    {error}
                  </span>
                )}
              </div>
            )
          })}
          <button
            type="submit"
            className="button primary block"
            disabled={placeOrder.isPending || !quote.data?.can_order}
            data-testid="checkout-submit-button"
          >
            {placeOrder.isPending ? 'Placing order...' : 'Place order'}
          </button>
          {quote.data && !quote.data.can_order && (
            <p className="field-error" role="alert">
              Some items in your cart are no longer available in that quantity. <Link to="/cart">Review your cart</Link>
            </p>
          )}
        </form>

        <aside className="panel summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <ul className="summary-lines">
            {(quote.data?.lines ?? []).map((line) => (
              <li key={line.product_id}>
                <span>
                  {line.name} <span className="muted">× {line.quantity}</span>
                </span>
                <Money amount={line.line_total} />
              </li>
            ))}
          </ul>
          {quote.data ? (
            <OrderTotals
              subtotal={quote.data.subtotal}
              shippingFee={quote.data.shipping_fee}
              total={quote.data.total}
              freeShippingFrom={quote.data.free_shipping_from}
              testIdPrefix="checkout"
            />
          ) : (
            <p className="muted">Working out the total...</p>
          )}
          <Link to="/cart" className="continue-link">
            Back to cart
          </Link>
        </aside>
      </div>
    </>
  )
}
