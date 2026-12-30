import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Checkout from './pages/Checkout'
import { Placed, Track } from './pages/Orders'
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
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-placed" element={<Placed />} />
        <Route path="track" element={<Track />} />
        <Route path="*" element={<Empty title="This page does not exist" action="Go to the shop" />} />
      </Route>
    </Routes>
  )
}
