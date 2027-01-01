import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { useApi } from '../api'
import { ProductGrid, Skeletons } from '../components/ProductList'
import { CloseButton, Dialog, Empty, ErrorNote, Stars } from '../components/ui'
import { STORE_NAME, money } from '../config'

const FILTER_KEYS = ['category', 'q', 'min', 'max', 'stock', 'sale', 'rating']
const SORTS = [['newest', 'Newest'], ['popular', 'Best selling'], ['rating', 'Top rated'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['name', 'Name']]

// Typed values stay local until submitted, so each keystroke does not reload the list.
function SearchField({ value, onSubmit }) {
  const [text, setText] = useState(value)
  return (
    <form className="filter-group" role="search" onSubmit={(e) => { e.preventDefault(); onSubmit(text.trim()) }}>
      <label className="filter-title">Search
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength="80" placeholder="Then press Enter" />
      </label>
    </form>
  )
}

function PriceFilter({ min, max, facets, onApply }) {
  const [from, setFrom] = useState(min)
  const [to, setTo] = useState(max)
  return (
    <form className="filter-group" onSubmit={(e) => { e.preventDefault(); onApply({ min: from, max: to }) }}>
      <fieldset>
        <legend className="filter-title">Price (Rs)</legend>
        <div className="price-inputs">
          <input type="number" min="0" step="1" aria-label="Lowest price" placeholder={facets?.minPrice ?? 'Min'} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="number" min="0" step="1" aria-label="Highest price" placeholder={facets?.maxPrice ?? 'Max'} value={to} onChange={(e) => setTo(e.target.value)} />
          <button type="submit" className="button ghost small">Apply</button>
        </div>
      </fieldset>
    </form>
  )
}

function Filters({ params, update, categories, facets }) {
  const category = params.get('category') || ''
  const rating = params.get('rating') || ''
  const q = params.get('q') || ''
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  return (
    <>
      <SearchField key={q} value={q} onSubmit={(value) => update({ q: value })} />
      <div className="filter-group" role="group" aria-label="Category">
        <p className="filter-title">Category</p>
        {[{ id: 0, slug: '', name: 'All products' }, ...categories].map((c) => (
          <button type="button" className="filter-option" key={c.id} aria-pressed={category === c.slug} onClick={() => update({ category: c.slug })}>
            <span>{c.name}</span>
            <small>{c.id ? facets?.counts[c.id] || 0 : facets?.total}</small>
          </button>
        ))}
      </div>
      <PriceFilter key={`${min}-${max}`} min={min} max={max} facets={facets} onApply={update} />
      <fieldset className="filter-group">
        <legend className="filter-title">Availability</legend>
        <label className="check"><input type="checkbox" checked={params.get('stock') === 'true'} onChange={(e) => update({ stock: e.target.checked ? 'true' : '' })} />In stock only</label>
        <label className="check"><input type="checkbox" checked={params.get('sale') === 'true'} onChange={(e) => update({ sale: e.target.checked ? 'true' : '' })} />On sale</label>
      </fieldset>
      <fieldset className="filter-group">
        <legend className="filter-title">Customer rating</legend>
        {['', '4', '3'].map((value) => (
          <label className="check" key={value}>
            <input type="radio" name="rating" checked={rating === value} onChange={() => update({ rating: value })} />
            {value ? <><Stars value={Number(value)} /> and up</> : 'Any rating'}
          </label>
        ))}
      </fieldset>
    </>
  )
}

function Pages({ page, pages, onChange }) {
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="button ghost small" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      {numbers.map((n, i) => (
        <span key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && <i>…</i>}
          <button type="button" className="page-number" aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)} aria-label={`Page ${n}`}>{n}</button>
        </span>
      ))}
      <button type="button" className="button ghost small" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}

export default function Shop() {
  const { categories } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const sort = params.get('sort') || 'newest'
  const page = Number(params.get('page')) || 1

  const query = new URLSearchParams({ sort, page })
  FILTER_KEYS.forEach((key) => params.get(key) && query.set(key, params.get(key)))
  const products = useApi(`/products?${query}`)
  const facets = useApi('/facets').data
  const current = categories.find((c) => c.slug === params.get('category'))
  const q = params.get('q')
  const onSale = params.get('sale') === 'true'
  const title = q ? `Results for “${q}”` : current?.name || (onSale ? 'On sale' : 'All products')

  useEffect(() => { document.title = `${current?.name || (onSale ? 'Sale' : 'Shop')} | ${STORE_NAME}` }, [current, onSale])

  const update = (changes) => setParams((previous) => {
    const next = new URLSearchParams(previous)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }, { preventScrollReset: true })
  const clear = () => setParams({})

  const chipLabel = {
    category: () => current?.name || params.get('category'),
    q: () => `“${q}”`,
    min: () => `From ${money(Number(params.get('min')))}`,
    max: () => `Up to ${money(Number(params.get('max')))}`,
    stock: () => 'In stock',
    sale: () => 'On sale',
    rating: () => `${params.get('rating')} stars and up`,
  }
  const applied = FILTER_KEYS.filter((key) => params.get(key))
  const filters = <Filters params={params} update={update} categories={categories} facets={facets} />

  return (
    <div className="wrap page">
      <header className="page-head">
        <h1>{title}</h1>
        {current?.description && !q && <p>{current.description}</p>}
      </header>
      <div className="shop-layout">
        <aside className="sidebar" aria-label="Filters">{filters}</aside>
        <div>
          <div className="toolbar">
            <button type="button" className="button ghost small filter-toggle" onClick={() => setDrawer(true)}>
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters{applied.length > 0 && ` (${applied.length})`}
            </button>
            <p className="hint" aria-live="polite">{products.data ? `${products.data.total} ${products.data.total === 1 ? 'product' : 'products'}` : ' '}</p>
            <label className="sort">Sort by
              <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          {applied.length > 0 && (
            <div className="applied">
              {applied.map((key) => (
                <button type="button" key={key} onClick={() => update({ [key]: '' })} aria-label={`Remove filter ${chipLabel[key]()}`}>{chipLabel[key]()} <X size={13} aria-hidden="true" /></button>
              ))}
              <button type="button" className="link" onClick={clear}>Clear all</button>
            </div>
          )}
          <ErrorNote>{products.error}</ErrorNote>
          {products.loading && <Skeletons count={6} />}
          {products.data && !products.data.items.length && (
            <Empty title="No products match">
              <p className="hint">Remove a filter or two to see more.</p>
              <button type="button" className="button" onClick={clear}>Clear filters</button>
            </Empty>
          )}
          {products.data && <ProductGrid products={products.data.items} />}
          {products.data?.pages > 1 && <Pages page={page} pages={products.data.pages} onChange={(n) => { update({ page: n > 1 ? String(n) : '' }); window.scrollTo(0, 0) }} />}
        </div>
      </div>
      <Dialog open={drawer} onClose={() => setDrawer(false)} className="drawer left" label="Filters">
        <div className="drawer-body">
          <header><h2>Filters</h2><CloseButton onClick={() => setDrawer(false)} /></header>
          <div className="drawer-scroll">{filters}</div>
          <footer><button type="button" className="button block" onClick={() => setDrawer(false)}>Show {products.data?.total ?? ''} results</button></footer>
        </div>
      </Dialog>
    </div>
  )
}
