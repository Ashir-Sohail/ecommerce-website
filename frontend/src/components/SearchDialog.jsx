import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useApi } from '../api'
import { money } from '../config'
import { CloseButton, Dialog } from './ui'

function SearchPanel({ categories, onClose }) {
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const navigate = useNavigate()

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])
  const results = useApi(term.length > 1 ? `/products?${new URLSearchParams({ q: term, limit: '5' })}` : null)

  const submit = (event) => {
    event.preventDefault()
    const value = query.trim()
    onClose()
    navigate(value ? `/shop?${new URLSearchParams({ q: value })}` : '/shop')
  }

  return (
    <div className="wrap search-panel">
      <form role="search" onSubmit={submit}>
        <Search size={20} aria-hidden="true" />
        <input type="search" aria-label="Search products" placeholder="Search for lamps, linen, bowls" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus maxLength="80" />
        <CloseButton onClick={onClose} />
      </form>
      {term.length > 1 ? (
        <div aria-live="polite">
          {results.error && <p className="error">{results.error}</p>}
          {results.data && !results.data.items.length && <p className="hint">Nothing matches “{term}”. Try a shorter word.</p>}
          <ul className="suggestions">
            {results.data?.items.map((p) => (
              <li key={p.id}>
                <Link to={`/product/${p.slug}`} onClick={onClose}>
                  <img src={p.image || '/favicon.svg'} alt="" width="48" height="60" />
                  <span>{p.name}<small>{p.category.name}</small></span>
                  <strong>{money(p.price)}</strong>
                </Link>
              </li>
            ))}
          </ul>
          {results.data?.total > 5 && <button type="button" className="link" onClick={submit}>See all {results.data.total} results</button>}
        </div>
      ) : (
        <div className="search-links">
          {categories.map((c) => <Link key={c.id} to={`/shop?category=${c.slug}`} onClick={onClose}>{c.name}</Link>)}
        </div>
      )}
    </div>
  )
}

export default function SearchDialog({ open, onClose, categories }) {
  return (
    <Dialog open={open} onClose={onClose} className="search-dialog" label="Search">
      <SearchPanel categories={categories} onClose={onClose} />
    </Dialog>
  )
}
