import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import ProductCard from '../components/ProductCard'
import { ErrorNote, Loading } from '../components/ui'
import { STORE_NAME } from '../config'

export default function Home() {
  const categories = useApi('/categories')
  const featured = useApi('/products?featured=true&limit=4')
  useEffect(() => { document.title = `${STORE_NAME} | Home goods` }, [])

  return (
    <>
      <section className="hero">
        <div>
          <h1>Made for slow evenings</h1>
          <p>Stoneware, brass light, washed linen and oiled wood. A small collection, chosen to be used every day.</p>
          <div className="row">
            <Link className="button" to="/shop">Shop the collection</Link>
            <Link className="link" to="/shop?sort=newest">See what is new</Link>
          </div>
        </div>
        <div className="niches" aria-hidden="true">
          {['vase', 'lamp', 'jug'].map((art) => <div key={art}><img src={`/products/${art}.svg`} alt="" /></div>)}
        </div>
      </section>

      <section>
        <h2>Shop by room and use</h2>
        <ErrorNote>{categories.error}</ErrorNote>
        <ul className="categories">
          {categories.data?.map((c) => (
            <li key={c.id}>
              <Link to={`/shop?category=${c.slug}`}>
                <div className="frame">{c.image && <img src={c.image} alt="" loading="lazy" />}</div>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="row between">
          <h2>Favourites</h2>
          <Link className="link" to="/shop">View all products</Link>
        </div>
        <ErrorNote>{featured.error}</ErrorNote>
        {featured.loading ? <Loading /> : (
          <div className="product-grid">{featured.data?.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        )}
      </section>
    </>
  )
}
