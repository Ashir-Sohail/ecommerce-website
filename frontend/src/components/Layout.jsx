import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import CartDrawer from './CartDrawer'
import { useCart } from '../cart'
import { STORE_NAME, money } from '../config'

const whatsappLink = 'https://wa.me/923045224142?text=Hi%2C%20I%27d%20like%20to%20know%20more%20about%20your%20collection.'

export default function Layout() {
  const { count, setOpen, settings } = useCart()
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const [headerSearch, setHeaderSearch] = useState('')
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => { setHeaderSearch(new URLSearchParams(search).get('q') || '') }, [search])
  const submitSearch = (event) => {
    event.preventDefault()
    const query = headerSearch.trim()
    navigate(query ? `/shop?q=${encodeURIComponent(query)}` : '/shop')
  }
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
          <form className="site-search" role="search" onSubmit={submitSearch}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.1 4.1" /></svg>
            <input type="search" aria-label="Search products" placeholder="Search products" value={headerSearch} onChange={(event) => setHeaderSearch(event.target.value)} />
            <button type="submit">Search</button>
          </form>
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
        <div className="wrap footer-main">
          <div className="footer-brand">
            <span className="footer-eyebrow">A slower kind of living</span>
            <Link to="/" className="brand">{STORE_NAME}<span className="footer-mark" aria-hidden="true">✳</span></Link>
            <p>Thoughtful pieces for the everyday rituals that make a house feel like home.</p>
          </div>
          <div className="footer-links">
            <div className="footer-column">
              <span className="footer-label">Explore</span>
              <Link to="/shop">Shop the collection</Link>
              <Link to="/shop?sort=newest">New arrivals</Link>
            </div>
            <div className="footer-column">
              <span className="footer-label">Here to help</span>
              <Link to="/track">Track your order</Link>
              <a href={whatsappLink} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
            </div>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>© {new Date().getFullYear()} {STORE_NAME}. Made for home.</span>
          <span className="footer-note"><span aria-hidden="true">✦</span> Made to be lived with</span>
        </div>
      </footer>
      <a className="whatsapp-widget" href={whatsappLink} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3.5a12 12 0 0 0-10.3 18.2l-1.5 5.5 5.7-1.5A12 12 0 1 0 16 3.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M12.1 10.3c-.3-.6-.6-.6-.9-.6h-.7c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.8 5.1c.8.3 1.4.5 1.9.6.8.2 1.5.2 2 0 .6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4s-.3-.2-.6-.4-1.8-.9-2.1-1-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.4 9.4 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.7l.5-.5.3-.6c.1-.2 0-.4 0-.6l-1-2.3Z" fill="currentColor" /></svg>
        <span>Chat with us</span>
      </a>
      <CartDrawer />
    </>
  )
}
