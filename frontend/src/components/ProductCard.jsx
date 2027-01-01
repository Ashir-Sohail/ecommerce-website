import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Heart, ShoppingBag } from 'lucide-react'
import { Price, Stars } from './ui'
import QuickView from './QuickView'
import { useCart } from '../cart'
import { useWishlist } from '../wishlist'

export function WishButton({ product }) {
  const { has, toggle } = useWishlist()
  const saved = has(product.id)
  return (
    <button type="button" className="icon-button wish" aria-pressed={saved} onClick={() => toggle(product)}
      aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}>
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export default function ProductCard({ product }) {
  const { add } = useCart()
  const [quick, setQuick] = useState(false)
  const soldOut = product.stock < 1
  const off = product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0
  return (
    <article className="card">
      <div className="card-media">
        <Link to={`/product/${product.slug}`} className="frame" tabIndex={-1} aria-hidden="true">
          {product.image && <img src={product.image} alt="" loading="lazy" width="400" height="500" />}
          {product.images?.[0] && <img className="second" src={product.images[0]} alt="" loading="lazy" />}
        </Link>
        <div className="badges">
          {soldOut ? <span className="badge">Sold out</span> : (
            <>
              {off > 0 && <span className="badge sale">{off}% off</span>}
              {product.stock <= 5 && <span className="badge">Only {product.stock} left</span>}
            </>
          )}
        </div>
        <WishButton product={product} />
        <button type="button" className="quick-button" onClick={() => setQuick(true)}><Eye size={16} aria-hidden="true" /> Quick view</button>
      </div>
      <div className="card-info">
        <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
        {product.rating?.count > 0 && <Stars value={product.rating.average} count={product.rating.count} />}
        <div className="card-buy">
          <Price {...product} />
          <button type="button" className="icon-button add" disabled={soldOut} onClick={() => add(product)}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`}>
            <ShoppingBag size={18} />
          </button>
        </div>
      </div>
      <QuickView product={product} open={quick} onClose={() => setQuick(false)} />
    </article>
  )
}
