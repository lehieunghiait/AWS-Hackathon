import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api } from '../api'
import { CATEGORIES, filterProducts, GRADES, NO_FILTER, SORT_OPTIONS, sortProducts, type ProductFilter, type SortKey } from '../catalog'
import CompareBar from '../components/CompareBar'
import ProductCard from '../components/ProductCard'
import { EmptyState, ErrorState, Loading } from '../components/StateMessage'
import type { Category, Grade } from '../types'

export default function Home() {
  const products = useQuery({ queryKey: ['products'], queryFn: api.getProducts })
  const [filter, setFilter] = useState<ProductFilter>(NO_FILTER)
  const [sort, setSort] = useState<SortKey>('featured')
  const visible = useMemo(() => sortProducts(filterProducts(products.data ?? [], filter), sort), [products.data, filter, sort])
  const filtered = filter.search.trim() !== '' || filter.category !== 'all' || filter.grade !== 'all' || sort !== 'featured'

  return (
    <>
      <section className="hero">
        <h1>Refurbished laptops, phones and tablets</h1>
        <p className="tagline">Every device shows its condition grade and battery health before you buy.</p>
      </section>

      <section className="filters panel" aria-label="Search and filters">
        <label className="field grow">
          Search by name
          <input
            type="search"
            placeholder="For example MacBook or Pixel"
            value={filter.search}
            onChange={(event) => setFilter({ ...filter, search: event.target.value })}
            data-testid="home-search-input"
          />
        </label>
        <label className="field">
          Category
          <select
            value={filter.category}
            onChange={(event) => setFilter({ ...filter, category: event.target.value as Category | 'all' })}
            data-testid="home-category-select"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Condition grade
          <select
            value={filter.grade}
            onChange={(event) => setFilter({ ...filter, grade: event.target.value as Grade | 'all' })}
            data-testid="home-grade-select"
          >
            <option value="all">All grades</option>
            {GRADES.map((grade) => (
              <option key={grade.value} value={grade.value}>
                {grade.value} · {grade.meaning}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Sort by
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} data-testid="home-sort-select">
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {filtered && (
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setFilter(NO_FILTER)
              setSort('featured')
            }}
            data-testid="home-clear-button"
          >
            Clear filters
          </button>
        )}
      </section>

      {products.isPending && <Loading label="Loading devices..." />}
      {products.isError && <ErrorState message={products.error.message} onRetry={() => products.refetch()} />}
      {products.data && (
        <>
          <p className="result-count muted" data-testid="home-result-count">
            Showing {visible.length} of {products.data.length} devices
          </p>
          <CompareBar products={products.data} />
          {visible.length === 0 ? (
            <EmptyState>No devices match your search. Try another name or clear the filters.</EmptyState>
          ) : (
            <div className="product-grid">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
