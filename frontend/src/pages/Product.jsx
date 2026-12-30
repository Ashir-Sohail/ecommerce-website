import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api'
import { useCart } from '../cart'
import { Empty, Loading, Price, Quantity } from '../components/ui'
import { STORE_NAME } from '../config'

function Details({ product }) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const soldOut = product.stock < 1
  return (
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
  )
}

export default function Product() {
  const { slug } = useParams()
  const { data, error, loading } = useApi(`/products/${encodeURIComponent(slug)}`)
  useEffect(() => { if (data) document.title = `${data.name} | ${STORE_NAME}` }, [data])

  if (loading) return <Loading />
  if (error) return <Empty title={error} action="Back to the shop" />
  return <Details key={data.id} product={data} />
}
