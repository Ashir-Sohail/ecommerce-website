import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CloseButton, Dialog, Price, Quantity, Stars } from './ui'
import { useCart } from '../cart'

export default function QuickView({ product, open, onClose }) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const soldOut = product.stock < 1
  return (
    <Dialog open={open} onClose={onClose} className="modal quick-view" label={product.name}>
      <div className="quick-body">
        <div className="frame">{product.image && <img src={product.image} alt={product.name} />}</div>
        <div className="quick-info">
          <CloseButton onClick={onClose} />
          <h2>{product.name}</h2>
          {product.rating?.count > 0 && <Stars value={product.rating.average} count={product.rating.count} />}
          <Price {...product} />
          <p className="quick-text">{product.description}</p>
          <div className="row">
            {!soldOut && <Quantity label={product.name} value={quantity} max={Math.min(product.stock, 20)} onChange={setQuantity} />}
            <button type="button" className="button" disabled={soldOut} onClick={() => { onClose(); add(product, quantity) }}>
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          </div>
          <Link className="link" to={`/product/${product.slug}`} onClick={onClose}>View full details</Link>
        </div>
      </div>
    </Dialog>
  )
}
