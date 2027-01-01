import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'
import { api } from '../api'
import { useAccount } from '../account'
import { useToast } from '../toast'
import { Empty, ErrorNote, Summary, Timeline } from '../components/ui'
import { STORE_NAME, money } from '../config'

function OrderDetails({ order }) {
  return (
    <div className="panel">
      <p className="row between"><strong>{order.orderNumber}</strong><span className={`status ${order.status}`}>{order.status}</span></p>
      <Timeline status={order.status} />
      <ul className="plain">
        {order.items.map((i) => <li key={i.name} className="row between nowrap"><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}
      </ul>
      <Summary {...order} />
    </div>
  )
}

export function Placed() {
  const { state: order } = useLocation()
  const { customer } = useAccount()
  const toast = useToast()
  useEffect(() => { document.title = `Order placed | ${STORE_NAME}` }, [])
  if (!order) return <div className="wrap page"><Empty title="No recent order to show" action="Track an order" to="/track" /></div>

  const copy = () => navigator.clipboard.writeText(order.orderNumber)
    .then(() => toast('Order number copied'), () => toast('Select the number to copy it'))
  return (
    <section className="wrap page narrow">
      <div className="success-head">
        <CircleCheck size={48} strokeWidth={1.2} aria-hidden="true" />
        <h1>Thank you, order placed</h1>
        <p>Your order number is <strong>{order.orderNumber}</strong>. Keep it: you need it with your email to track the order. Pay {money(order.total)} in cash when it arrives.</p>
        <div className="row center">
          <button type="button" className="button ghost" onClick={copy}>Copy order number</button>
          {customer && <Link className="button ghost" to="/account">View my orders</Link>}
          <Link className="button" to="/shop">Continue shopping</Link>
        </div>
      </div>
      <OrderDetails order={order} />
    </section>
  )
}

export function Track() {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  useEffect(() => { document.title = `Track order | ${STORE_NAME}` }, [])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setOrder(null)
    setSending(true)
    try {
      setOrder(await api('/orders/track', { method: 'POST', body: Object.fromEntries(new FormData(event.target)) }))
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="wrap page narrow">
      <header className="page-head"><h1>Track an order</h1><p>Enter the order number and the email you used.</p></header>
      <form onSubmit={submit} className="form panel">
        <label>Order number<input name="orderNumber" required maxLength="20" placeholder="CL-0000000000" /></label>
        <label>Email used for the order<input name="email" type="email" required maxLength="150" /></label>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="button" disabled={sending}>{sending ? 'Looking…' : 'Find order'}</button>
      </form>
      {order && <OrderDetails order={order} />}
    </section>
  )
}
