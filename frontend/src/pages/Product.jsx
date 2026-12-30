import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api'
import { useCart } from '../cart'
import ProductCard from '../components/ProductCard'
import { Empty, Loading, Price, Quantity } from '../components/ui'
import { STORE_NAME } from '../config'

function Details({ product }) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const related = useApi(`/products?${new URLSearchParams({ category: product.category.slug, limit: '5', sort: 'newest' })}`)
  const recommendations = related.data?.items.filter((item) => item.id !== product.id).slice(0, 4) || []
  const soldOut = product.stock < 1

  return (
    <>
      <section className="product">
        <div className="frame">{product.image && <img src={product.image} alt={product.name} width="400" height="500" />}</div>
        <div>
          <Link className="link" to={`/shop?category=${product.category.slug}`}>{product.category.name}</Link>
          <h1>{product.name}</h1>
          <Price {...product} />
          <p className="description">{product.description}</p>
          <p className="hint">{soldOut ? 'Sold out for now.' : product.stock <= 5 ? `Only ${product.stock} left.` : 'In stock.'}</p>
          <div className="row">
            {!soldOut && <Quantity label={product.name} value={quantity} max={Math.min(product.stock, 20)} onChange={setQuantity} />}
            <button type="button" className="button" disabled={soldOut} onClick={() => add(product, quantity)}>
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          </div>
        </div>
      </section>
      {recommendations.length > 0 && (
        <section className="related-products">
          <div className="row between">
            <div>
              <p className="related-eyebrow">Keep exploring</p>
              <h2>You may also like</h2>
            </div>
            <Link className="link" to={`/shop?category=${product.category.slug}`}>View all {product.category.name.toLowerCase()}</Link>
          </div>
          <div className="product-grid">
            {recommendations.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { data, error, loading } = useApi(`/products/${encodeURIComponent(slug)}`)
  useEffect(() => {
    if (!data) return undefined
    document.title = data.metaTitle || `${data.name} | ${STORE_NAME}`
    const description = document.querySelector('meta[name="description"]')
    if (!description) return undefined
    const previous = description.content
    description.content = data.metaDescription || data.description.slice(0, 160)
    return () => { description.content = previous }
  }, [data])

  if (loading) return <Loading />
  if (error) return <Empty title={error} action="Back to the shop" />
  return <Details key={data.id} product={data} />
}
