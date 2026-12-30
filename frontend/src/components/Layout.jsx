import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import CartDrawer from './CartDrawer'
import { useCart } from '../cart'
import { STORE_NAME, money } from '../config'

export default function Layout() {
  const { count, setOpen, settings } = useCart()
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const { pathname } = useLocation()

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch { /* storage blocked */ }
    setTheme(next)
  }

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {settings.freeShippingFrom > 0 && <p className="announce">Free delivery on orders over {money(settings.freeShippingFrom)}. Pay cash when it arrives.</p>}
      <header className="site-header">
        <div className="wrap">
          <Link to="/" className="brand">{STORE_NAME}</Link>
          <nav aria-label="Main">
            <NavLink to="/shop">Shop</NavLink>
            <NavLink to="/track">Track order</NavLink>
          </nav>
          <div className="actions">
            <button type="button" className="link" onClick={toggle}>{theme === 'dark' ? 'Light' : 'Dark'} mode</button>
            <button type="button" className="cart-button" onClick={() => setOpen(true)} aria-label={`Cart, ${count} items`}>
              Cart <span>{count}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="wrap"><Outlet /></main>
      <footer className="site-footer">
        <div className="wrap">
          <div>
            <p className="brand">{STORE_NAME}</p>
            <p>Ceramics, lighting, linen and wood for a calmer home.</p>
          </div>
          <nav aria-label="Footer">
            <Link to="/shop">All products</Link>
            <Link to="/track">Track an order</Link>
          </nav>
        </div>
      </footer>
      <CartDrawer />
    </>
  )
}
