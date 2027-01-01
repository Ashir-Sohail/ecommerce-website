import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Checkout from './pages/Checkout'
import { Placed, Track } from './pages/Orders'
import Cart from './pages/Cart'
import Account from './pages/Account'
import Wishlist from './pages/Wishlist'
import Info from './pages/Info'
import { Empty, Loading } from './components/ui'

// Shoppers never download the admin code.
const Admin = lazy(() => import('./pages/Admin'))
// Set ADMIN_PATH in .env. This hides the page from casual visitors only; the password protects it.
const adminPath = import.meta.env.VITE_ADMIN_PATH || 'manage-admin-login'

export default function App() {
  return (
    <Routes>
      {/* The admin has its own full-screen layout, without the shop header and footer. */}
      <Route path={adminPath} element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="account" element={<Account />} />
        <Route path="account/:section" element={<Account />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="order-placed" element={<Placed />} />
        <Route path="track" element={<Track />} />
        {/* About us, FAQs and the refund policy, written in the admin. */}
        <Route path=":slug" element={<Info />} />
        <Route path="*" element={<div className="wrap page"><Empty title="This page does not exist" action="Go to the shop" /></div>} />
      </Route>
    </Routes>
  )
}
