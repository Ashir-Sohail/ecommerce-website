import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApi } from '../api'
import ProductCard from '../components/ProductCard'
import { Empty, ErrorNote, Loading } from '../components/ui'
import { STORE_NAME } from '../config'

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const q = params.get('q') || ''
  const sort = params.get('sort') || 'newest'
  const page = Number(params.get('page')) || 1
  const [search, setSearch] = useState(q)
  const [lastQ, setLastQ] = useState(q)
  // Follow the address bar when it changes from outside the search box.
  if (q !== lastQ) {
    setLastQ(q)
    if (search.trim() !== q) setSearch(q)
  }

  const categories = useApi('/categories')
  const products = useApi(`/products?${new URLSearchParams({ category, q, sort, page })}`)
  const current = categories.data?.find((c) => c.slug === category)

  useEffect(() => { document.title = `${current?.name || 'Shop'} | ${STORE_NAME}` }, [current])

  const update = (changes, options) => setParams((previous) => {
    const next = new URLSearchParams(previous)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }, options)

  // Search after the typing pauses.
  useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => update({ q: search.trim() }, { replace: true }), 300)
    return () => clearTimeout(timer)
  })

  return (
    <section>
      <h1>{current?.name || 'All products'}</h1>
      <div className="filters">
        <div className="chips" role="group" aria-label="Category">
          {[{ slug: '', name: 'All' }, ...(categories.data || [])].map((c) => (
            <button type="button" key={c.slug} aria-pressed={category === c.slug} onClick={() => update({ category: c.slug })}>{c.name}</button>
          ))}
        </div>
        <input type="search" placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort" value={sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
      </div>

      <ErrorNote>{products.error}</ErrorNote>
      {products.loading && <Loading />}
      {products.data && !products.data.items.length && (
        <Empty title="No products match">
          <button type="button" className="button" onClick={() => { setSearch(''); setParams({}) }}>Clear filters</button>
        </Empty>
      )}
      <div className="product-grid">{products.data?.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      {products.data?.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="button ghost" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
          <span>Page {page} of {products.data.pages}</span>
          <button type="button" className="button ghost" disabled={page >= products.data.pages} onClick={() => update({ page: String(page + 1) })}>Next</button>
        </nav>
      )}
    </section>
  )
}
