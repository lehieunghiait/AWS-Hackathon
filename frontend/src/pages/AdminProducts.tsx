import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router'
import { api, imageUrl } from '../api'
import { categoryLabel } from '../catalog'
import AdminNav from '../components/AdminNav'
import GradeBadge from '../components/GradeBadge'
import Money from '../components/Money'
import { ErrorState, Loading } from '../components/StateMessage'

export default function AdminProducts() {
  const products = useQuery({ queryKey: ['products'], queryFn: api.getProducts })
  const saved = (useLocation().state as { saved?: string } | null)?.saved

  return (
    <>
      <AdminNav />
      <div className="page-heading">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="button primary" data-testid="admin-product-add-button">
          Add product
        </Link>
      </div>
      {saved && (
        <p className="notice" role="status" data-testid="admin-saved-notice">
          Saved {saved}.
        </p>
      )}
      {products.isPending && <Loading label="Loading products..." />}
      {products.isError && <ErrorState message={products.error.message} onRetry={() => products.refetch()} />}
      {products.data && (
        <div className="panel table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>ID</th>
                <th>Name</th>
                <th>Category</th>
                <th>Grade</th>
                <th>Battery</th>
                <th className="number">Price</th>
                <th className="number">Stock</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.data.map((product) => (
                <tr key={product.id} data-testid="admin-product-row" data-product-id={product.id}>
                  <td>
                    {product.image ? (
                      <img className="thumb" src={imageUrl(product.image)!} alt="" />
                    ) : (
                      <span className="thumb thumb-empty">No photo</span>
                    )}
                  </td>
                  <td className="mono">{product.id}</td>
                  <td className="strong">{product.name}</td>
                  <td>{categoryLabel(product.category)}</td>
                  <td>
                    <GradeBadge grade={product.grade} />
                  </td>
                  <td className="mono" data-testid="admin-product-battery">
                    {product.battery === null ? <span className="muted">No battery</span> : `${product.battery}%`}
                  </td>
                  <td className="number">
                    <Money amount={product.price} />
                  </td>
                  <td className="number" data-testid="admin-product-stock">
                    <span className="mono">{product.stock}</span>
                    {product.stock === 0 && <span className="stock-note sold-out"> Sold out</span>}
                  </td>
                  <td>
                    <Link to={`/admin/products/${product.id}/edit`} data-testid="admin-product-edit-link">
                      Edit
                    </Link>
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
