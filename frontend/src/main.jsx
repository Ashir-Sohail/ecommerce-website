import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/bodoni-moda'
import '@fontsource-variable/figtree'
import './index.css'
import App from './App.jsx'
import { AccountProvider } from './account.jsx'
import { CartProvider } from './cart.jsx'
import { ToastProvider } from './toast.jsx'
import { WishlistProvider } from './wishlist.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AccountProvider>
          <WishlistProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </WishlistProvider>
        </AccountProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
