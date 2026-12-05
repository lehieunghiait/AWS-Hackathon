import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, ApiError } from '../api'
import { useCart } from '../cart'
import { categoryLabel, gradeMeaning } from '../catalog'
import BatteryInfo from '../components/BatteryInfo'
import GradeBadge from '../components/GradeBadge'
import Money from '../components/Money'
import ProductPhoto from '../components/ProductPhoto'
import QuantityInput from '../components/QuantityInput'
import { ErrorState, Loading } from '../components/StateMessage'

export default function Product() {
  const { id = '' } = useParams()
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api.getProduct(id) })
  const cart = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState<number | null>(null)

  if (product.isPending) return <Loading label="Loading device..." />
  if (product.isError) {
    if (product.error instanceof ApiError && product.error.status === 404) {
      return (
        <div className="panel state-message">
          <p>This device was not found.</p>
          <Link to="/">Back to the store</Link>
        </div>
      )
    }
    return <ErrorState message={product.error.message} onRetry={() => product.refetch()} />
  }

  const item = product.data
  const inCart = cart.quantityOf(item.id)
  const available = Math.max(item.stock - inCart, 0)
  const soldOut = item.stock <= 0
  const chosen = Math.min(quantity, Math.max(available, 1))

  const addToCart = () => {
    cart.dispatch({ type: 'add', product: item, quantity: chosen })
    setAdded(chosen)
    setQuantity(1)
  }

  return (
    <>
      <Link to="/" className="back-link">
        ← Back to all devices
      </Link>
      <div className="product-detail">
        <div className="panel detail-photo">
          <ProductPhoto image={item.image} name={item.name} dimmed={soldOut} />
        </div>
        <div className="panel detail-info">
          <p className="product-category">{categoryLabel(item.category)}</p>
          <h1>{item.name}</h1>
          <Money amount={item.price} className="detail-price" testId="product-price" />

          <section className="detail-section">
            <h2>Condition</h2>
            <p className="detail-grade">
              <GradeBadge grade={item.grade} /> Grade {item.grade} means {gradeMeaning(item.grade).toLowerCase()}.
            </p>
          </section>

          {item.battery !== null && (
            <section className="detail-section">
              <h2>Battery health</h2>
              <BatteryInfo battery={item.battery} large testId="product-battery" />
            </section>
          )}

          {item.description && (
            <section className="detail-section">
              <h2>Description</h2>
              <p className="description">{item.description}</p>
            </section>
          )}

          <section className="detail-section">
            <h2>Stock</h2>
            <p className={`stock-line ${soldOut ? 'sold-out' : ''}`.trim()} data-testid="product-stock">
              {soldOut ? 'Sold out' : `${item.stock} in stock`}
              {inCart > 0 && <span className="muted"> · {inCart} in your cart</span>}
            </p>
          </section>

          {!soldOut && available > 0 && (
            <div className="buy-row">
              <QuantityInput value={chosen} max={available} onChange={setQuantity} label="Quantity" testId="product-quantity-input" />
              <button type="button" className="button primary" onClick={addToCart} data-testid="product-add-button">
                Add to cart
              </button>
            </div>
          )}
          {!soldOut && available === 0 && (
            <button type="button" className="button primary" disabled data-testid="product-add-button">
              All available units are in your cart
            </button>
          )}
          {soldOut && (
            <button type="button" className="button primary" disabled data-testid="product-add-button">
              Sold out
            </button>
          )}

          {added !== null && (
            <p className="notice" role="status" data-testid="product-added-notice">
              Added {added} to your cart. <Link to="/cart">View cart</Link>
            </p>
          )}
        </div>
      </div>
    </>
  )
}
