import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useCart } from '../cart'
import { Empty, ErrorNote, Summary } from '../components/ui'
import { STORE_NAME, money } from '../config'

export default function Checkout() {
  const cart = useCart()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const { refresh } = cart

  useEffect(() => { document.title = `Checkout | ${STORE_NAME}`; refresh().catch(() => {}) }, [refresh])

  async function submit(event) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      const customer = Object.fromEntries(new FormData(event.target))
      const order = await api('/orders', {
        method: 'POST',
        body: { ...customer, items: cart.items.map((i) => ({ productId: i.id, quantity: i.quantity })) },
      })
      navigate('/order-placed', { state: order, replace: true })
      cart.clear()
    } catch (err) {
      setError(err.message)
      refresh().catch(() => {})
      setSending(false)
    }
  }

  if (!cart.items.length) return <Empty title="Your cart is empty" action="Browse the shop" />
  return (
    <section className="checkout">
      <form onSubmit={submit} className="form">
        <h1>Checkout</h1>
        <div className="two">
          <label>Full name<input name="customerName" autoComplete="name" required minLength="2" maxLength="100" /></label>
          <label>City<input name="city" autoComplete="address-level2" required minLength="2" maxLength="80" /></label>
        </div>
        <div className="two">
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength="150" /></label>
          <label>Phone<input name="phone" type="tel" autoComplete="tel" required minLength="7" maxLength="30" /></label>
        </div>
        <label>Delivery address<input name="address" autoComplete="street-address" required minLength="8" maxLength="300" /></label>
        <label>Delivery notes (optional)<textarea name="notes" rows="3" maxLength="500" /></label>
        <p className="hint">Payment is cash on delivery.</p>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="button checkout-submit" disabled={sending}>{sending ? 'Placing order…' : `Place order, ${money(cart.total)}`}</button>
      </form>
      <aside className="panel">
        <h2>Order summary</h2>
        <ul className="plain">
          {cart.items.map((i) => <li key={i.id} className="row between"><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}
        </ul>
        <Summary {...cart} />
      </aside>
    </section>
  )
}
