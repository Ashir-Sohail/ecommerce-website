import ProductCard from './ProductCard'
import { ErrorNote } from './ui'
import { useApi } from '../api'

export const Skeletons = ({ count = 4 }) => (
  <div className="product-grid" role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton-card"><div /><span /><span /></div>)}
  </div>
)

export const ProductGrid = ({ products }) => (
  <div className="product-grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
)

// A titled row of products loaded by id, in the order given.
export function ProductsById({ ids, title }) {
  const { data, error } = useApi(ids.length ? `/products?limit=48&ids=${ids.join(',')}` : null)
  const products = ids.map((id) => data?.items.find((p) => p.id === id)).filter(Boolean)
  if (error) return <ErrorNote>{error}</ErrorNote>
  if (!products.length) return null
  return (
    <section className="section">
      <div className="section-head"><h2>{title}</h2></div>
      <ProductGrid products={products} />
    </section>
  )
}
