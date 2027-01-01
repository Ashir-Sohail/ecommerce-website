import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import CartDrawer from './CartDrawer'
import Header from './Header'
import { useApi } from '../api'
import { useCart } from '../cart'
import { STORE_NAME, WHATSAPP_LINK, money } from '../config'

const year = new Date().getFullYear()

export default function Layout() {
  const { settings } = useCart()
  const categories = useApi('/categories').data || []
  const pages = useApi('/pages').data || []
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
    // The target may render a moment after the page changes.
    else setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 100)
  }, [pathname, hash])

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header categories={categories} />
      <main id="main"><Outlet context={{ categories }} /></main>
      <footer className="site-footer">
        <div className="wrap footer-main">
          <div className="footer-brand">
            <Link to="/" className="brand">{STORE_NAME}</Link>
            <p>Thoughtful pieces for the everyday rituals that make a house feel like home.</p>
            <p className="footer-facts">Cash on delivery.{settings.freeShippingFrom > 0 && ` Free delivery over ${money(settings.freeShippingFrom)}.`}</p>
          </div>
          <div className="footer-column">
            <h2>Shop</h2>
            <Link to="/shop">All products</Link>
            {categories.map((c) => <Link key={c.id} to={`/shop?category=${c.slug}`}>{c.name}</Link>)}
          </div>
          <div className="footer-column">
            <h2>Your account</h2>
            <Link to="/account">Orders and details</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Cart</Link>
          </div>
          <div className="footer-column">
            <h2>Help</h2>
            {pages.map((p) => <Link key={p.slug} to={`/${p.slug}`}>{p.title}</Link>)}
            <Link to="/track">Track an order</Link>
            <Link to="/#contact">Send a message</Link>
            <a href={WHATSAPP_LINK} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
          </div>
        </div>
        <div className="wrap footer-bottom">© {year} {STORE_NAME}</div>
      </footer>
      <a className="whatsapp-widget" href={WHATSAPP_LINK} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3.5a12 12 0 0 0-10.3 18.2l-1.5 5.5 5.7-1.5A12 12 0 1 0 16 3.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M12.1 10.3c-.3-.6-.6-.6-.9-.6h-.7c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.8 5.1c.8.3 1.4.5 1.9.6.8.2 1.5.2 2 0 .6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4s-.3-.2-.6-.4-1.8-.9-2.1-1-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.4 9.4 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.7l.5-.5.3-.6c.1-.2 0-.4 0-.6l-1-2.3Z" fill="currentColor" /></svg>
      </a>
      <CartDrawer />
    </>
  )
}
