import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { read, write } from './storage'
import { applyColor } from './theme'

const CartContext = createContext(null)
export const useCart = () => useContext(CartContext)
const limit = (item) => Math.min(item.stock, 20)

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => read('cart', []))
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState({ shippingFee: 0, freeShippingFrom: 0 })

  useEffect(() => write('cart', items), [items])
  useEffect(() => {
    api('/settings').then((data) => { setSettings(data); applyColor(data.themeColor) }).catch(() => {})
  }, [])

  // Re-read price and stock so the cart never shows stale values.
  const refresh = useCallback(async () => {
    const ids = read('cart', []).map((i) => i.id)
    if (!ids.length) return
    const { items: fresh } = await api(`/products?limit=48&ids=${ids.join(',')}`)
    setItems((current) => current.flatMap((item) => {
      const p = fresh.find((f) => f.id === item.id)
      if (!p || p.stock < 1) return []
      return [{ ...item, name: p.name, slug: p.slug, price: p.price, image: p.image, stock: p.stock, quantity: Math.min(item.quantity, limit(p)) }]
    }))
  }, [])
  useEffect(() => { refresh().catch(() => {}) }, [refresh])

  const value = useMemo(() => {
    const add = (product, quantity = 1, { show = true } = {}) => {
      const { id, name, slug, price, image, stock } = product
      setItems((current) => {
        const existing = current.find((i) => i.id === id)
        if (!existing) return [...current, { id, name, slug, price, image, stock, quantity: Math.min(quantity, limit(product)) }]
        return current.map((i) => (i.id === id ? { ...i, stock, quantity: Math.min(i.quantity + quantity, limit(product)) } : i))
      })
      if (show) setOpen(true)
    }
    const setQuantity = (id, quantity) => setItems((current) =>
      current.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(quantity, limit(i))) } : i)))
    const remove = (id) => setItems((current) => current.filter((i) => i.id !== id))
    const count = items.reduce((n, i) => n + i.quantity, 0)
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0)
    const shipping = !items.length || subtotal >= settings.freeShippingFrom ? 0 : settings.shippingFee
    return { items, add, setQuantity, remove, clear: () => setItems([]), count, subtotal, shipping, total: subtotal + shipping, settings, open, setOpen, refresh }
  }, [items, open, settings, refresh])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
