import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, useApi } from '../api'
import { useAccount } from '../account'
import { useCart } from '../cart'
import { useToast } from '../toast'
import { Empty, ErrorNote, Loading, Summary, Timeline } from '../components/ui'
import { STORE_NAME, WHATSAPP_LINK, money } from '../config'

const date = new Intl.DateTimeFormat('en-PK', { dateStyle: 'long' })
// Only paths on this site, so a shared link cannot send someone elsewhere after sign-in.
const safeNext = (value) => (value && /^\/(?![/\\])/.test(value) ? value : '')

function useSubmit(action) {
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setSending(true)
    setError('')
    try {
      await action(Object.fromEntries(new FormData(form)), form)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }
  return { error, sending, submit }
}

function SignIn() {
  const { login, register } = useAccount()
  const [mode, setMode] = useState('login')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const joining = mode === 'register'
  const { error, sending, submit } = useSubmit(async (values) => {
    await (joining ? register : login)(values)
    const next = safeNext(params.get('next'))
    if (next) navigate(next, { replace: true })
  })

  return (
    <section className="auth">
      <div className="tabs" role="group" aria-label="Sign in or create an account">
        <button type="button" aria-pressed={!joining} onClick={() => setMode('login')}>Sign in</button>
        <button type="button" aria-pressed={joining} onClick={() => setMode('register')}>Create account</button>
      </div>
      <form className="form panel" onSubmit={submit} key={mode}>
        <h1>{joining ? 'Create your account' : 'Welcome back'}</h1>
        {joining && <label>Full name<input name="name" autoComplete="name" required minLength="2" maxLength="100" /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength="150" /></label>
        <label>Password<input name="password" type="password" autoComplete={joining ? 'new-password' : 'current-password'} required minLength={joining ? 8 : 1} maxLength="128" /></label>
        {joining && <p className="hint">At least 8 characters.</p>}
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="button large" disabled={sending}>{sending ? 'Please wait…' : joining ? 'Create account' : 'Sign in'}</button>
        {!joining && <p className="hint">Forgot your password? <a className="link" href={WHATSAPP_LINK} target="_blank" rel="noreferrer">Message us</a> and we will give you a temporary one.</p>}
      </form>
    </section>
  )
}

function Orders() {
  const { data, error, reload } = useApi('/account/orders')
  const { reload: reloadAccount } = useAccount()
  const { add } = useCart()
  const toast = useToast()
  const [confirming, setConfirming] = useState('')
  const [actionError, setActionError] = useState('')

  async function cancel(order) {
    setActionError('')
    try {
      await api(`/account/orders/${order.orderNumber}/cancel`, { method: 'POST' })
      toast(`Order ${order.orderNumber} cancelled`)
    } catch (err) {
      setActionError(err.message)
      reloadAccount()
    }
    setConfirming('')
    reload()
  }

  // Adds what is still for sale, at today's price.
  async function reorder(order) {
    setActionError('')
    try {
      const ids = order.items.map((i) => i.productId).filter(Boolean)
      const fresh = ids.length ? (await api(`/products?limit=48&ids=${ids.join(',')}`)).items : []
      let added = 0
      for (const item of order.items) {
        const product = fresh.find((p) => p.id === item.productId)
        if (product?.stock > 0) { add(product, item.quantity); added += 1 }
      }
      if (added < order.items.length) toast(added ? 'Some items are no longer available' : 'These items are no longer available')
    } catch (err) {
      setActionError(err.message)
    }
  }

  if (error) return <ErrorNote>{error}</ErrorNote>
  if (!data) return <Loading />
  if (!data.length) return <Empty title="No orders yet" action="Start shopping"><p className="hint">Orders placed while signed in appear here. For a guest order, use <Link className="link" to="/track">order tracking</Link>.</p></Empty>
  return (
    <div className="orders">
      <ErrorNote>{actionError}</ErrorNote>
      {data.map((order) => (
        <article className="panel order" key={order.orderNumber}>
          <header className="row between">
            <div><h3>{order.orderNumber}</h3><small>Placed {date.format(new Date(order.createdAt))}</small></div>
            <span className={`status ${order.status}`}>{order.status}</span>
          </header>
          <Timeline status={order.status} />
          <ul className="summary-items">
            {order.items.map((i) => (
              <li key={i.name}>
                <img src={i.image || '/favicon.svg'} alt="" width="48" height="60" />
                <span>{i.slug ? <Link to={`/product/${i.slug}`}>{i.name}</Link> : i.name}<small>Quantity {i.quantity}</small></span>
                <strong>{money(i.price * i.quantity)}</strong>
              </li>
            ))}
          </ul>
          <details><summary>Total {money(order.total)}</summary><Summary {...order} /></details>
          <div className="row">
            <button type="button" className="button ghost small" onClick={() => reorder(order)}>Order again</button>
            {order.canCancel && confirming !== order.orderNumber && <button type="button" className="link danger" onClick={() => setConfirming(order.orderNumber)}>Cancel order</button>}
            {confirming === order.orderNumber && (
              <span className="row">
                <span>Cancel this order?</span>
                <button type="button" className="button small" onClick={() => cancel(order)}>Yes, cancel it</button>
                <button type="button" className="link" onClick={() => setConfirming('')}>Keep it</button>
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}

function Profile() {
  const { customer, setCustomer, reload } = useAccount()
  const toast = useToast()
  const { error, sending, submit } = useSubmit(async (values) => {
    try {
      const data = await api('/account/profile', { method: 'PUT', body: values })
      setCustomer(data.customer)
      toast('Your details are saved')
    } catch (err) {
      if (err.status === 401) await reload()
      throw err
    }
  })
  return (
    <form className="form panel" onSubmit={submit}>
      <h2>Your details</h2>
      <label>Full name<input name="name" autoComplete="name" required minLength="2" maxLength="100" defaultValue={customer.name} /></label>
      <label>Email<input value={customer.email} disabled /></label>
      <label>Phone<input name="phone" type="tel" autoComplete="tel" minLength="7" maxLength="30" defaultValue={customer.phone} /></label>
      <label>Delivery address<input name="address" autoComplete="street-address" minLength="8" maxLength="300" defaultValue={customer.address} /></label>
      <label>City<input name="city" autoComplete="address-level2" minLength="2" maxLength="80" defaultValue={customer.city} /></label>
      <ErrorNote>{error}</ErrorNote>
      <button type="submit" className="button" disabled={sending}>Save details</button>
    </form>
  )
}

function Password() {
  const { reload } = useAccount()
  const toast = useToast()
  const { error, sending, submit } = useSubmit(async (values, form) => {
    if (values.newPassword !== values.confirm) throw new Error('New passwords do not match')
    try {
      await api('/account/password', { method: 'PUT', body: values })
      form.reset()
      toast('Password changed. Other devices have been signed out.')
    } catch (err) {
      if (err.status === 401) await reload()
      throw err
    }
  })
  return (
    <form className="form panel" onSubmit={submit}>
      <h2>Change password</h2>
      <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required maxLength="128" /></label>
      <label>New password<input name="newPassword" type="password" autoComplete="new-password" required minLength="8" maxLength="128" /></label>
      <label>Repeat new password<input name="confirm" type="password" autoComplete="new-password" required minLength="8" maxLength="128" /></label>
      <ErrorNote>{error}</ErrorNote>
      <button type="submit" className="button" disabled={sending}>Change password</button>
    </form>
  )
}

const SECTIONS = { orders: ['Orders', Orders], details: ['Details', Profile], password: ['Password', Password] }

export default function Account() {
  const { section = 'orders' } = useParams()
  const { customer, ready, logout } = useAccount()
  const toast = useToast()
  useEffect(() => { document.title = `${customer ? 'My account' : 'Sign in'} | ${STORE_NAME}` }, [customer])

  if (!ready) return <div className="wrap page"><Loading /></div>
  if (!customer) return <div className="wrap page"><SignIn /></div>
  if (!Object.hasOwn(SECTIONS, section)) return <Navigate to="/account" replace />
  const Section = SECTIONS[section][1]
  return (
    <div className="wrap page">
      <header className="page-head"><h1>Hello, {customer.name.split(' ')[0]}</h1></header>
      <div className="account-layout">
        <nav className="account-nav" aria-label="Account">
          {Object.entries(SECTIONS).map(([key, [label]]) => (
            <Link key={key} to={key === 'orders' ? '/account' : `/account/${key}`} aria-current={section === key ? 'page' : undefined}>{label}</Link>
          ))}
          <Link to="/wishlist">Wishlist</Link>
          <button type="button" onClick={() => logout().catch((err) => toast(err.message))}>Sign out</button>
        </nav>
        <div><Section /></div>
      </div>
    </div>
  )
}
