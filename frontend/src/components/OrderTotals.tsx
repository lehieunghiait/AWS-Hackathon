import Money from './Money'

interface Props {
  subtotal: number
  shippingFee: number
  total: number
  freeShippingFrom?: number
  testIdPrefix: string
}

/** Subtotal, shipping and total exactly as the backend computed them. */
export default function OrderTotals({ subtotal, shippingFee, total, freeShippingFrom, testIdPrefix }: Props) {
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>
          <Money amount={subtotal} testId={`${testIdPrefix}-subtotal`} />
        </dd>
      </div>
      <div>
        <dt>
          Shipping
          {freeShippingFrom !== undefined && (
            <span className="muted small">
              {' '}
              (free from <Money amount={freeShippingFrom} />)
            </span>
          )}
        </dt>
        <dd>
          <Money amount={shippingFee} testId={`${testIdPrefix}-shipping`} />
        </dd>
      </div>
      <div className="totals-total">
        <dt>Total</dt>
        <dd>
          <Money amount={total} testId={`${testIdPrefix}-total`} />
        </dd>
      </div>
    </dl>
  )
}
