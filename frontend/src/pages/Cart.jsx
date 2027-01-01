import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CartLines } from '../components/CartDrawer'
import { DeliveryProgress, Empty, Summary } from '../components/ui'
import { useCart } from '../cart'
import { useWishlist } from '../wishlist'
import { STORE_NAME } from '../config'

export default function Cart() {
  const cart = useCart()
  const wishlist = useWishlist()
  const { refresh } = cart
  useEffect(() => { document.title = `Cart | ${STORE_NAME}`; refresh().catch(() => {}) }, [refresh])

  const saveForLater = (item) => {
    if (!wishlist.has(item.id)) wishlist.toggle(item)
    cart.remove(item.id)
  }

  return (
    <div className="wrap page">
      <header className="page-head"><h1>Your cart</h1></header>
      {!cart.items.length ? <Empty title="Your cart is empty" action="Browse the shop" /> : (
        <div className="two-column">
          <div>
            <DeliveryProgress subtotal={cart.subtotal} freeShippingFrom={cart.settings.freeShippingFrom} />
            <CartLines>
              {(item) => <button type="button" className="link" onClick={() => saveForLater(item)}>Save for later</button>}
            </CartLines>
            <Link className="link" to="/shop">Continue shopping</Link>
          </div>
          <aside className="panel summary-panel">
            <h2>Order summary</h2>
            <Summary {...cart} />
            <Link className="button large block" to="/checkout">Check out</Link>
            <p className="hint">Payment is cash on delivery.</p>
          </aside>
        </div>
      )}
    </div>
  )
}
