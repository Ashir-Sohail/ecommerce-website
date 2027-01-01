import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import { useAccount } from '../account'
import { useWishlist } from '../wishlist'
import { ProductGrid, Skeletons } from '../components/ProductList'
import { Empty, ErrorNote } from '../components/ui'
import { STORE_NAME } from '../config'

export default function Wishlist() {
  const { customer } = useAccount()
  const { ids } = useWishlist()
  useEffect(() => { document.title = `Wishlist | ${STORE_NAME}` }, [])
  const { data, error } = useApi(ids.length ? `/products?limit=48&ids=${ids.slice(0, 48).join(',')}` : null)
  // Keep the list steady while it reloads after removing an item.
  const products = data?.items.filter((p) => ids.includes(p.id))

  return (
    <div className="wrap page">
      <header className="page-head">
        <h1>Wishlist</h1>
        {!customer && ids.length > 0 && <p><Link className="link" to="/account?next=/wishlist">Sign in</Link> to keep this list on all your devices.</p>}
      </header>
      <ErrorNote>{error}</ErrorNote>
      {!ids.length && <Empty title="Nothing saved yet" action="Browse the shop"><p className="hint">Tap the heart on a product to keep it here.</p></Empty>}
      {ids.length > 0 && !products && !error && <Skeletons />}
      {products && <ProductGrid products={products} />}
    </div>
  )
}
