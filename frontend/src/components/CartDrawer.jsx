import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../cart'
import { money } from '../config'
import { Quantity } from './ui'

export default function CartDrawer() {
  const { items, open, setOpen, setQuantity, remove, subtotal, settings, refresh } = useCart()
  const ref = useRef(null)

  // A native modal dialog traps focus and closes on Escape.
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) { dialog.showModal(); refresh().catch(() => {}) }
    if (!open && dialog.open) dialog.close()
  }, [open, refresh])

  const remaining = settings.freeShippingFrom - subtotal
  return (
    <dialog ref={ref} className="drawer" aria-label="Your cart" onClose={() => setOpen(false)}
      onClick={(e) => e.target === ref.current && setOpen(false)}>
      <div className="drawer-body">
        <header>
          <h2>Your cart</h2>
          <button type="button" className="link" onClick={() => setOpen(false)}>Close</button>
        </header>
        {!items.length ? (
          <div className="state">
            <p>Nothing here yet.</p>
            <Link className="button" to="/shop" onClick={() => setOpen(false)}>Browse the shop</Link>
          </div>
        ) : (
          <>
            <ul className="lines">
              {items.map((item) => (
                <li key={item.id}>
                  <img src={item.image || '/favicon.svg'} alt="" width="72" height="90" />
                  <div>
                    <Link to={`/product/${item.slug}`} onClick={() => setOpen(false)}>{item.name}</Link>
                    <span>{money(item.price)}</span>
                    <div className="row">
                      <Quantity label={item.name} value={item.quantity} max={Math.min(item.stock, 20)} onChange={(q) => setQuantity(item.id, q)} />
                      <button type="button" className="link" onClick={() => remove(item.id)}>Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer>
              <p className="hint">{remaining > 0 ? `Add ${money(remaining)} more for free delivery.` : 'Delivery is free on this order.'}</p>
              <p className="row between"><span>Subtotal</span><strong>{money(subtotal)}</strong></p>
              <Link className="button block" to="/checkout" onClick={() => setOpen(false)}>Check out</Link>
            </footer>
          </>
        )}
      </div>
    </dialog>
  )
}
