import { Link } from 'react-router'
import { categoryLabel } from '../catalog'
import type { Product } from '../types'
import BatteryInfo from './BatteryInfo'
import GradeBadge from './GradeBadge'
import Money from './Money'
import ProductPhoto from './ProductPhoto'

export default function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0
  return (
    <article className="product-card" data-testid="product-card" data-product-id={product.id}>
      <Link to={`/products/${product.id}`} className="product-card-link" data-testid="product-card-link">
        <div className="product-card-photo">
          <ProductPhoto image={product.image} name={product.name} dimmed={soldOut} />
          {soldOut && (
            <span className="sold-out-tag" data-testid="product-card-sold-out">
              Sold out
            </span>
          )}
        </div>
        <div className="product-card-body">
          <p className="product-category">{categoryLabel(product.category)}</p>
          <h2 className="product-name">{product.name}</h2>
          <div className="product-meta">
            <GradeBadge grade={product.grade} />
            <BatteryInfo battery={product.battery} testId="product-card-battery" />
          </div>
          <div className="product-price-row">
            <Money amount={product.price} className="price" testId="product-card-price" />
            <span className={`stock-note ${soldOut ? 'sold-out' : ''}`.trim()}>
              {soldOut ? 'Sold out' : `${product.stock} in stock`}
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
