import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { useAccount } from './account'
import { useToast } from './toast'
import { read, write } from './storage'

const WishlistContext = createContext(null)
export const useWishlist = () => useContext(WishlistContext)

// Visitors keep their wishlist in this browser. Signing in moves it to the account.
export function WishlistProvider({ children }) {
  const { customer, ready } = useAccount()
  const toast = useToast()
  const [ids, setIds] = useState(() => read('wishlist', []))
  const email = customer?.email || ''

  useEffect(() => {
    if (!ready) return undefined
    let active = true
    if (email) {
      api('/account/wishlist', { method: 'POST', body: { ids: read('wishlist', []) } })
        .then((products) => {
          write('wishlist', [])
          if (active) setIds(products.map((p) => p.id))
        })
        .catch(() => {})
    } else {
      // Also runs after signing out, so one person's list is not left on screen.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIds(read('wishlist', []))
    }
    return () => { active = false }
  }, [email, ready])

  const toggle = useCallback(async (product) => {
    const saved = ids.includes(product.id)
    const next = saved ? ids.filter((id) => id !== product.id) : [product.id, ...ids]
    setIds(next)
    toast(saved ? `Removed ${product.name} from your wishlist` : `Saved ${product.name} to your wishlist`)
    if (!email) return write('wishlist', next)
    try {
      if (saved) await api(`/account/wishlist/${product.id}`, { method: 'DELETE' })
      else await api('/account/wishlist', { method: 'POST', body: { ids: [product.id] } })
    } catch (err) {
      setIds(ids)
      toast(err.message)
    }
  }, [ids, email, toast])

  const value = useMemo(() => ({ ids, has: (id) => ids.includes(id), toggle }), [ids, toggle])
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
