import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '../cart'
import { money } from '../config'
import { CloseButton, DeliveryProgress, Dialog, Quantity } from './ui'

export function CartLines({ onNavigate, children }) {
  const { items, setQuantity, remove } = useCart()
  return (
    <ul className="lines">
      {items.map((item) => (
        <li key={item.id}>
          <img src={item.image || '/favicon.svg'} alt="" width="84" height="105" />
          <div>
            <div className="row between nowrap">
              <Link to={`/product/${item.slug}`} onClick={onNavigate}>{item.name}</Link>
              <strong>{money(item.price * item.quantity)}</strong>
            </div>
            <span className="hint">{money(item.price)} each</span>
            <div className="row">
              <Quantity label={item.name} value={item.quantity} max={Math.min(item.stock, 20)} onChange={(q) => setQuantity(item.id, q)} />
              <button type="button" className="link" onClick={() => remove(item.id)}>Remove</button>
              {children?.(item)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function CartDrawer() {
  const { items, count, open, setOpen, subtotal, settings, refresh } = useCart()
  const close = () => setOpen(false)
  useEffect(() => { if (open) refresh().catch(() => {}) }, [open, refresh])

  return (
    <Dialog open={open} onClose={close} className="drawer" label="Your cart">
      <div className="drawer-body">
        <header><h2>Your cart {count > 0 && <small>{count} {count === 1 ? 'item' : 'items'}</small>}</h2><CloseButton onClick={close} /></header>
        {!items.length ? (
          <div className="state">
            <ShoppingBag size={34} strokeWidth={1.2} aria-hidden="true" />
            <p>Your cart is empty.</p>
            <Link className="button" to="/shop" onClick={close}>Browse the shop</Link>
          </div>
        ) : (
          <>
            <DeliveryProgress subtotal={subtotal} freeShippingFrom={settings.freeShippingFrom} />
            <CartLines onNavigate={close} />
            <footer>
              <p className="row between"><span>Subtotal</span><strong>{money(subtotal)}</strong></p>
              <Link className="button block" to="/checkout" onClick={close}>Check out</Link>
              <Link className="button ghost block" to="/cart" onClick={close}>View cart</Link>
            </footer>
          </>
        )}
      </div>
    </Dialog>
  )
}
