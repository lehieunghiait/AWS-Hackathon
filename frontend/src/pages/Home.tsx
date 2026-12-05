import { useQuery } from '@tanstack/react-query'
import { api, imageUrl } from '../api'

/** Milestone 01 placeholder: proves the store reads the sample data through the JSON API. */
export default function Home() {
  const products = useQuery({ queryKey: ['products'], queryFn: api.getProducts })

  return (
    <main className="container page">
      <h1>Take Ownership</h1>
      {products.isPending && <p className="muted">Loading devices...</p>}
      {products.isError && <p role="alert">{products.error.message}</p>}
      {products.data && (
        <ul>
          {products.data.map((product) => (
            <li key={product.id} data-testid="product-card" data-product-id={product.id}>
              {product.image && <img src={imageUrl(product.image)!} alt={product.name} width={80} />}
              {product.name}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
