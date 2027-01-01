import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Banknote, PackageSearch, Share2, Truck } from 'lucide-react'
import { useApi } from '../api'
import { useCart } from '../cart'
import { useToast } from '../toast'
import { WishButton } from '../components/ProductCard'
import { ProductGrid, ProductsById } from '../components/ProductList'
import Reviews from '../components/Reviews'
import { Empty, Loading, Price, Quantity, Stars } from '../components/ui'
import { STORE_NAME, money } from '../config'
import { recentIds, rememberProduct } from '../recent'

function Gallery({ product }) {
  const photos = [product.image, ...(product.images || [])].filter(Boolean)
  const [active, setActive] = useState(0)
  // Moving the pointer over the photo zooms into that spot.
  const zoom = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--x', `${((event.clientX - box.left) / box.width) * 100}%`)
    event.currentTarget.style.setProperty('--y', `${((event.clientY - box.top) / box.height) * 100}%`)
  }
  return (
    <div className="gallery">
      <div className="frame zoom" onPointerMove={zoom}>{photos[active] && <img src={photos[active]} alt={product.name} width="640" height="800" />}</div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((src, i) => (
            <button type="button" key={src + i} aria-pressed={i === active} aria-label={`Show photo ${i + 1}`} onClick={() => setActive(i)}><img src={src} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  )
}

function Details({ product, reload }) {
  const { add, settings } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [barVisible, setBarVisible] = useState(false)
  const buttons = useRef(null)
  const [recent] = useState(() => recentIds().filter((id) => id !== product.id).slice(0, 4))
  const related = useApi(`/products?${new URLSearchParams({ category: product.category.slug, limit: '5' })}`)
  const popular = useApi('/products?sort=popular&stock=true&limit=9')
  // Same category first, topped up with best sellers so the row is never half empty.
  const recommendations = related.data && popular.data
    ? [...related.data.items, ...popular.data.items]
      .filter((item, i, all) => item.id !== product.id && all.findIndex((other) => other.id === item.id) === i)
      .slice(0, 4)
    : []
  const soldOut = product.stock < 1
  const saving = product.compareAtPrice > product.price ? product.compareAtPrice - product.price : 0

  useEffect(() => { rememberProduct(product.id) }, [product.id])
  // On small screens, keep "Add to cart" reachable once the main button has scrolled away.
  useEffect(() => {
    const check = () => setBarVisible(buttons.current.getBoundingClientRect().bottom < 0)
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])

  const buyNow = () => { add(product, quantity, { show: false }); navigate('/checkout') }
  async function share() {
    const data = { title: product.name, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(data.url)
        toast('Link copied')
      }
    } catch (err) {
      if (err.name !== 'AbortError') toast('Copy the link from your address bar')
    }
  }

  return (
    <>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link to="/">Home</Link></li>
          <li><Link to={`/shop?category=${product.category.slug}`}>{product.category.name}</Link></li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>
      <section className="product">
        <Gallery product={product} />
        <div className="product-info">
          <h1>{product.name}</h1>
          <a className="rating-link" href="#reviews">
            {product.rating.count > 0 ? <Stars value={product.rating.average} count={product.rating.count} /> : 'No reviews yet'}
          </a>
          <p className="product-price"><Price {...product} />{saving > 0 && <span className="saving">You save {money(saving)}</span>}</p>
          <p className="description">{product.description}</p>
          <p className={soldOut ? 'stock out' : product.stock <= 5 ? 'stock low-stock' : 'stock'}>
            {soldOut ? 'Sold out for now' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
          </p>
          <div ref={buttons} className="buy">
            {!soldOut && <Quantity label={product.name} value={quantity} max={Math.min(product.stock, 20)} onChange={setQuantity} />}
            <button type="button" className="button large grow" disabled={soldOut} onClick={() => add(product, quantity)}>{soldOut ? 'Sold out' : 'Add to cart'}</button>
            <WishButton product={product} />
          </div>
          {!soldOut && <button type="button" className="button ghost large block" onClick={buyNow}>Buy now</button>}
          <button type="button" className="link share" onClick={share}><Share2 size={15} aria-hidden="true" /> Share</button>
          <ul className="assurances">
            <li><Truck size={20} strokeWidth={1.5} aria-hidden="true" />{settings.freeShippingFrom > 0 ? `Delivery ${money(settings.shippingFee)}, free over ${money(settings.freeShippingFrom)}` : 'Free delivery'}</li>
            <li><Banknote size={20} strokeWidth={1.5} aria-hidden="true" />Cash on delivery</li>
            <li><PackageSearch size={20} strokeWidth={1.5} aria-hidden="true" />Track your order online</li>
          </ul>
        </div>
      </section>
      <Reviews slug={product.slug} onChange={reload} />
      {recommendations.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>You may also like</h2>
            <Link className="link" to={`/shop?category=${product.category.slug}`}>View all {product.category.name.toLowerCase()}</Link>
          </div>
          <ProductGrid products={recommendations} />
        </section>
      )}
      <ProductsById ids={recent} title="Recently viewed" />
      {!soldOut && (
        <div className={barVisible ? 'buy-bar show' : 'buy-bar'} inert={!barVisible}>
          <span>{product.name}<strong>{money(product.price)}</strong></span>
          <button type="button" className="button" onClick={() => add(product, quantity)}>Add to cart</button>
        </div>
      )}
    </>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { data, error, loading, reload } = useApi(`/products/${encodeURIComponent(slug)}`)
  useEffect(() => {
    if (!data) return undefined
    document.title = data.metaTitle || `${data.name} | ${STORE_NAME}`
    const description = document.querySelector('meta[name="description"]')
    if (!description) return undefined
    const previous = description.content
    description.content = data.metaDescription || data.description.slice(0, 160)
    return () => { description.content = previous }
  }, [data])

  return (
    <div className="wrap page">
      {loading && <Loading />}
      {error && <Empty title={error} action="Back to the shop" />}
      {data && <Details key={data.id} product={data} reload={reload} />}
    </div>
  )
}
