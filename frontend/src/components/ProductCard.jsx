import { Link } from 'react-router-dom'
import { Price } from './ui'
import { useCart } from '../cart'

export default function ProductCard({ product }) {
  const { add } = useCart()
  const soldOut = product.stock < 1
  return (
    <article className="card">
      <Link to={`/product/${product.slug}`} className="card-link">
        <div className="frame">
          {product.image && <img src={product.image} alt="" loading="lazy" width="400" height="500" />}
          {soldOut && <span className="tag">Sold out</span>}
          {!soldOut && product.compareAtPrice > product.price && <span className="tag">Sale</span>}
        </div>
        <h3>{product.name}</h3>
        <Price {...product} />
      </Link>
      <button type="button" className="button ghost" disabled={soldOut} onClick={() => add(product)}>
        {soldOut ? 'Sold out' : 'Add to cart'}
      </button>
    </article>
  )
}
