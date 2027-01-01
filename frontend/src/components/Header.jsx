import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, Menu, Moon, Search, ShoppingBag, Sun, UserRound } from 'lucide-react'
import SearchDialog from './SearchDialog'
import { CloseButton, Dialog } from './ui'
import { useAccount } from '../account'
import { useCart } from '../cart'
import { useWishlist } from '../wishlist'
import { STORE_NAME, money } from '../config'

export default function Header({ categories }) {
  const { count, setOpen, settings } = useCart()
  const { ids } = useWishlist()
  const { customer } = useAccount()
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const [searching, setSearching] = useState(false)
  const [menu, setMenu] = useState(false)
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch { /* storage blocked */ }
    setTheme(next)
  }
  const links = [
    { to: '/shop', label: 'Shop all', active: pathname === '/shop' && !params.get('category') && !params.get('sale') },
    ...categories.map((c) => ({ to: `/shop?category=${c.slug}`, label: c.name, active: pathname === '/shop' && params.get('category') === c.slug })),
    { to: '/shop?sale=true', label: 'Sale', active: pathname === '/shop' && params.get('sale') === 'true' },
  ]
  const navLinks = (onClick) => links.map((l) => (
    <Link key={l.to} to={l.to} onClick={onClick} aria-current={l.active ? 'page' : undefined}>{l.label}</Link>
  ))
  const themeLabel = theme === 'dark' ? 'Use light mode' : 'Use dark mode'

  return (
    <>
      {settings.freeShippingFrom > 0 && <p className="announce">Free delivery on orders over {money(settings.freeShippingFrom)}. Pay cash when it arrives.</p>}
      <header className="site-header">
        <div className="wrap header-row">
          <button type="button" className="icon-button menu-button" onClick={() => setMenu(true)} aria-label="Menu"><Menu size={22} /></button>
          <Link to="/" className="brand">{STORE_NAME}</Link>
          <nav aria-label="Main" className="main-nav">{navLinks()}</nav>
          <div className="actions">
            <button type="button" className="icon-button" onClick={() => setSearching(true)} aria-label="Search"><Search size={20} /></button>
            <button type="button" className="icon-button wide-only" onClick={toggle} aria-label={themeLabel} title={themeLabel}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
            <Link className="icon-button wide-only" to="/account" aria-label={customer ? `Account of ${customer.name}` : 'Sign in'} title={customer ? 'My account' : 'Sign in'}>
              <UserRound size={20} />{customer && <i className="dot" />}
            </Link>
            <Link className="icon-button" to="/wishlist" aria-label={`Wishlist, ${ids.length} items`}>
              <Heart size={20} />{ids.length > 0 && <span className="count">{ids.length}</span>}
            </Link>
            <button type="button" className="icon-button" onClick={() => setOpen(true)} aria-label={`Cart, ${count} items`}>
              <ShoppingBag size={20} />{count > 0 && <span className="count">{count}</span>}
            </button>
          </div>
        </div>
      </header>
      <SearchDialog open={searching} onClose={() => setSearching(false)} categories={categories} />
      <Dialog open={menu} onClose={() => setMenu(false)} className="drawer left" label="Menu">
        <div className="drawer-body">
          <header><span className="brand">{STORE_NAME}</span><CloseButton onClick={() => setMenu(false)} /></header>
          <nav className="menu-nav" aria-label="Menu">
            {navLinks(() => setMenu(false))}
            <hr />
            <Link to="/account" onClick={() => setMenu(false)}>{customer ? 'My account' : 'Sign in or register'}</Link>
            <Link to="/track" onClick={() => setMenu(false)}>Track an order</Link>
            <button type="button" onClick={toggle}>{themeLabel}</button>
          </nav>
        </div>
      </Dialog>
    </>
  )
}
