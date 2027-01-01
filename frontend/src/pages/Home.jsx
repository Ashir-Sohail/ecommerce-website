import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Banknote, MessageCircle, PackageSearch, Truck } from 'lucide-react'
import { useApi } from '../api'
import { useCart } from '../cart'
import ContactForm from '../components/ContactForm'
import Hero from '../components/Hero'
import { ProductGrid, ProductsById, Skeletons } from '../components/ProductList'
import { ErrorNote } from '../components/ui'
import { STORE_NAME, WHATSAPP_LINK, money } from '../config'
import { recentIds } from '../recent'

const TABS = [
  { id: 'featured', label: 'Favourites', query: 'featured=true', link: '/shop' },
  { id: 'new', label: 'New arrivals', query: 'sort=newest', link: '/shop?sort=newest' },
  { id: 'sale', label: 'On sale', query: 'sale=true', link: '/shop?sale=true' },
]

function Shelf() {
  const [tab, setTab] = useState(TABS[0])
  const products = useApi(`/products?limit=4&${tab.query}`)
  return (
    <section className="section">
      <div className="section-head">
        <div className="tabs" role="group" aria-label="Choose a selection">
          {TABS.map((t) => <button key={t.id} type="button" aria-pressed={tab.id === t.id} onClick={() => setTab(t)}>{t.label}</button>)}
        </div>
        <Link className="link" to={tab.link}>View all</Link>
      </div>
      <ErrorNote>{products.error}</ErrorNote>
      {products.loading ? <Skeletons /> : <ProductGrid products={products.data?.items || []} />}
      {products.data && !products.data.items.length && <p className="hint">Nothing here right now.</p>}
    </section>
  )
}

export default function Home() {
  const { categories } = useOutletContext()
  const { settings } = useCart()
  const [recent] = useState(recentIds)
  useEffect(() => { document.title = `${STORE_NAME} | Home goods` }, [])

  return (
    <>
      <Hero />
      <div className="wrap">
        <ul className="promises">
          <li><Truck size={22} strokeWidth={1.4} aria-hidden="true" /><div><strong>Free delivery</strong>{settings.freeShippingFrom > 0 ? <span>On orders over {money(settings.freeShippingFrom)}</span> : <span>On every order</span>}</div></li>
          <li><Banknote size={22} strokeWidth={1.4} aria-hidden="true" /><div><strong>Cash on delivery</strong><span>Pay when it arrives</span></div></li>
          <li><Link to="/track"><PackageSearch size={22} strokeWidth={1.4} aria-hidden="true" /><div><strong>Order tracking</strong><span>With your order number</span></div></Link></li>
          <li><a href={WHATSAPP_LINK} target="_blank" rel="noreferrer"><MessageCircle size={22} strokeWidth={1.4} aria-hidden="true" /><div><strong>Questions?</strong><span>Chat on WhatsApp</span></div></a></li>
        </ul>

        {categories.length > 0 && (
          <section className="section">
            <div className="section-head"><h2>Shop by room and use</h2></div>
            <ul className="categories">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link to={`/shop?category=${c.slug}`}>
                    <div className="arch">{c.image && <img src={c.image} alt="" loading="lazy" />}</div>
                    <h3>{c.name}</h3>
                    <p>{c.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Shelf />
        <ProductsById ids={recent.slice(0, 4)} title="Recently viewed" />
        <ContactForm />
      </div>
    </>
  )
}
