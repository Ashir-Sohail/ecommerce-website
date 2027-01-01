import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote } from 'lucide-react'
import { api, useApi } from '../api'
import { useAccount } from '../account'
import { useCart } from '../cart'
import { DeliveryProgress, Empty, ErrorNote, Loading, Summary } from '../components/ui'
import { STORE_NAME, money } from '../config'

export default function Checkout() {
  const cart = useCart()
  const { customer, ready } = useAccount()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const { refresh } = cart
  const refundPolicy = useApi('/pages').data?.find((p) => p.slug === 'refund-policy')

  useEffect(() => { document.title = `Checkout | ${STORE_NAME}`; refresh().catch(() => {}) }, [refresh])

  async function submit(event) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      const data = Object.fromEntries(new FormData(event.target))
      const order = await api('/orders', {
        method: 'POST',
        body: { ...data, saveDetails: data.saveDetails === 'on', items: cart.items.map((i) => ({ productId: i.id, quantity: i.quantity })) },
      })
      navigate('/order-placed', { state: order, replace: true })
      cart.clear()
    } catch (err) {
      setError(err.message)
      refresh().catch(() => {})
      setSending(false)
    }
  }

  if (!cart.items.length) return <div className="wrap page"><Empty title="Your cart is empty" action="Browse the shop" /></div>
  if (!ready) return <div className="wrap page"><Loading /></div>
  return (
    <div className="wrap page">
      <header className="page-head">
        <h1>Checkout</h1>
        {!customer && <p>Have an account? <Link className="link" to="/account?next=/checkout">Sign in</Link> to fill in your details and keep this order in your history.</p>}
      </header>
      <div className="two-column">
        {/* The key refills the fields if the customer signs in or out. */}
        <form onSubmit={submit} className="form" key={customer?.email || 'guest'}>
          <fieldset>
            <legend>Contact</legend>
            <label>Full name<input name="customerName" autoComplete="name" required minLength="2" maxLength="100" defaultValue={customer?.name} /></label>
            <div className="two">
              <label>Email<input name="email" type="email" autoComplete="email" required maxLength="150" defaultValue={customer?.email} /></label>
              <label>Phone<input name="phone" type="tel" autoComplete="tel" required minLength="7" maxLength="30" defaultValue={customer?.phone} /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Delivery</legend>
            <label>Delivery address<input name="address" autoComplete="street-address" required minLength="8" maxLength="300" defaultValue={customer?.address} /></label>
            <label>City<input name="city" autoComplete="address-level2" required minLength="2" maxLength="80" defaultValue={customer?.city} /></label>
            <label>Delivery notes (optional)<textarea name="notes" rows="3" maxLength="500" /></label>
            {customer && <label className="check"><input type="checkbox" name="saveDetails" defaultChecked />Save these details for next time</label>}
          </fieldset>
          <fieldset>
            <legend>Payment</legend>
            <div className="payment"><Banknote size={22} aria-hidden="true" /><div><strong>Cash on delivery</strong><span>Pay {money(cart.total)} when your order arrives.</span></div></div>
          </fieldset>
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" className="button large checkout-submit" disabled={sending}>{sending ? 'Placing order…' : `Place order, ${money(cart.total)}`}</button>
          {/* A new tab keeps what has been typed here. */}
          {refundPolicy && <p><a className="link" href="/refund-policy" target="_blank" rel="noreferrer">Read our {refundPolicy.title.toLowerCase()}</a></p>}
        </form>
        <aside className="panel summary-panel">
          <h2>Order summary</h2>
          <ul className="summary-items">
            {cart.items.map((i) => (
              <li key={i.id}>
                <img src={i.image || '/favicon.svg'} alt="" width="48" height="60" />
                <span>{i.name}<small>Quantity {i.quantity}</small></span>
                <strong>{money(i.price * i.quantity)}</strong>
              </li>
            ))}
          </ul>
          <Link className="link" to="/cart">Edit cart</Link>
          <Summary {...cart} />
          <DeliveryProgress subtotal={cart.subtotal} freeShippingFrom={cart.settings.freeShippingFrom} />
        </aside>
      </div>
    </div>
  )
}
