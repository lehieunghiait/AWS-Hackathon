import { Link } from 'react-router'
import { useCart } from '../cart'
import Money from '../components/Money'
import OrderTotals from '../components/OrderTotals'
import ProductPhoto from '../components/ProductPhoto'
import QuantityInput from '../components/QuantityInput'
import { EmptyState, ErrorState } from '../components/StateMessage'
import type { QuoteLine } from '../types'
import { useQuote } from '../useQuote'

function problemText(line: QuoteLine): string | null {
  if (line.problem === 'not_found') return 'This device is no longer available. Remove it to continue.'
  if (line.problem === 'sold_out') return 'Sold out. Remove it to continue.'
  if (line.problem === 'not_enough_stock') return `Only ${line.stock} left. Lower the quantity to continue.`
  return null
}

export default function Cart() {
  const cart = useCart()
  const quote = useQuote()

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

  const quoted = new Map(quote.data?.lines.map((line) => [line.product_id, line]))
  const ready = quote.data !== undefined && !quote.isFetching && quote.data.can_order

  return (
    <>
      <h1>Your cart</h1>
      <div className="checkout-layout">
        <section className="panel" aria-label="Cart lines">
          <ul className="cart-lines">
            {cart.lines.map((line) => {
              const current = quoted.get(line.product_id)
              const problem = current ? problemText(current) : null
              const maxQuantity = Math.max(current?.stock ?? line.stock, 1)
              // Display data comes from the backend quote; a line restored from storage has none until it arrives.
              const missing = current?.problem === 'not_found'
              const name = missing ? 'Device no longer available' : current?.name || line.name || 'Loading...'
              const unitPrice = current && !missing ? current.unit_price : line.price > 0 ? line.price : null
              const lineTotal = current && !missing ? current.line_total : line.price > 0 ? line.price * line.quantity : null
              return (
                <li key={line.product_id} className="cart-line" data-testid="cart-line" data-product-id={line.product_id}>
                  <Link to={`/products/${line.product_id}`} className="cart-line-photo">
                    <ProductPhoto image={missing ? null : (current?.image ?? line.image)} name={name} />
                  </Link>
                  <div className="cart-line-info">
                    <Link to={`/products/${line.product_id}`} className="cart-line-name" data-testid="cart-line-name">
                      {name}
                    </Link>
                    {unitPrice !== null && (
                      <span className="muted small">
                        <Money amount={unitPrice} /> each
                      </span>
                    )}
                    {problem && (
                      <span className="field-error" role="alert">
                        {problem}
                      </span>
                    )}
                  </div>
                  <QuantityInput
                    value={line.quantity}
                    max={maxQuantity}
                    onChange={(quantity) => cart.dispatch({ type: 'setQuantity', productId: line.product_id, quantity })}
                    label={`Quantity of ${name}`}
                    testId="cart-line-quantity-input"
                  />
                  {lineTotal !== null ? <Money amount={lineTotal} className="cart-line-total" /> : <span className="cart-line-total" />}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => cart.dispatch({ type: 'remove', productId: line.product_id })}
                    data-testid="cart-line-remove-button"
                  >
                    Remove
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="panel summary" aria-label="Order summary">
          <h2>Summary</h2>
          {quote.isError && <ErrorState message={quote.error.message} onRetry={() => quote.refetch()} />}
          {quote.data ? (
            <OrderTotals
              subtotal={quote.data.subtotal}
              shippingFee={quote.data.shipping_fee}
              total={quote.data.total}
              freeShippingFrom={quote.data.free_shipping_from}
              testIdPrefix="cart"
            />
          ) : (
            !quote.isError && <p className="muted">Working out the total...</p>
          )}
          {ready ? (
            <Link to="/checkout" className="button primary block" data-testid="cart-checkout-button">
              Go to checkout
            </Link>
          ) : (
            <button type="button" className="button primary block" disabled data-testid="cart-checkout-button">
              Go to checkout
            </button>
          )}
          <Link to="/" className="continue-link">
            Continue shopping
          </Link>
        </aside>
      </div>
    </>
  )
}
