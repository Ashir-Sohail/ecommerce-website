import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../api'
import { Empty, ErrorNote, Summary } from '../components/ui'
import { STORE_NAME, money } from '../config'

function OrderDetails({ order }) {
  return (
    <div className="panel">
      <p className="row between"><strong>{order.orderNumber}</strong><span className={`status ${order.status}`}>{order.status}</span></p>
      <ul className="plain">
        {order.items.map((i) => <li key={i.name} className="row between"><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}
      </ul>
      <Summary {...order} />
    </div>
  )
}

export function Placed() {
  const { state: order } = useLocation()
  useEffect(() => { document.title = `Order placed | ${STORE_NAME}` }, [])
  if (!order) return <Empty title="No recent order to show" action="Track an order" to="/track" />
  return (
    <section className="narrow">
      <h1>Order placed</h1>
      <p>Keep your order number, <strong>{order.orderNumber}</strong>. You need it with your email to track the order. Pay {money(order.total)} in cash when it arrives.</p>
      <OrderDetails order={order} />
    </section>
  )
}

export function Track() {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { document.title = `Track order | ${STORE_NAME}` }, [])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setOrder(null)
    try {
      setOrder(await api('/orders/track', { method: 'POST', body: Object.fromEntries(new FormData(event.target)) }))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="narrow">
      <h1>Track an order</h1>
      <form onSubmit={submit} className="form">
        <label>Order number<input name="orderNumber" required maxLength="20" placeholder="CL-0000000000" /></label>
        <label>Email used for the order<input name="email" type="email" required maxLength="150" /></label>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="button">Find order</button>
      </form>
      {order && <OrderDetails order={order} />}
    </section>
  )
}
