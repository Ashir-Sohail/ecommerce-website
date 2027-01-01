import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useApi } from '../api'
import { money } from '../config'

const slides = [
  { title: 'Made for slow evenings', description: 'Stoneware, warm light and thoughtful details, chosen to be used every day.', art: 'lamp', product: 'brass-dome-table-lamp', action: 'Shop the collection', to: '/shop' },
  { title: 'Gather around well', description: 'Hand-finished ceramics and useful pieces made for meals that linger.', art: 'bowl', product: 'speckled-serving-bowl', action: 'Explore ceramics', to: '/shop?category=ceramics' },
  { title: 'A softer place to land', description: 'Washed linen and tactile layers that make home feel a little more like you.', art: 'throw', product: 'washed-linen-throw', action: 'Shop textiles', to: '/shop?category=textiles' },
]
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Hero() {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [held, setHeld] = useState(false) // pointer or keyboard focus is on the hero
  const slide = slides[active]
  // The price tag shows the real product, and is left out if it no longer exists.
  const product = useApi(`/products/${slide.product}`).data

  useEffect(() => {
    if (!playing || held) return undefined
    const timer = setTimeout(() => setActive((n) => (n + 1) % slides.length), 6000)
    return () => clearTimeout(timer)
  }, [active, playing, held])
  const move = (step) => setActive((n) => (n + step + slides.length) % slides.length)

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Featured collections"
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="hero-copy">
        <div key={slide.title} className="hero-text">
          <h1>{slide.title}</h1>
          <p>{slide.description}</p>
          <div className="row">
            <Link className="button large" to={slide.to}>{slide.action}</Link>
            <Link className="link" to="/shop?sort=newest">See what is new</Link>
          </div>
        </div>
        <div className="hero-controls">
          <button type="button" className="icon-button outlined" onClick={() => move(-1)} aria-label="Previous slide"><ChevronLeft size={18} /></button>
          <button type="button" className="icon-button outlined" onClick={() => move(1)} aria-label="Next slide"><ChevronRight size={18} /></button>
          <button type="button" className="icon-button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause slides' : 'Play slides'}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <div className="hero-bars">
            {slides.map((s, i) => <button key={s.title} type="button" aria-label={`Show slide ${i + 1}: ${s.title}`} aria-current={i === active ? 'true' : undefined} onClick={() => setActive(i)} />)}
          </div>
        </div>
      </div>
      <div className={`hero-stage ${slide.art}`}>
        <div className="hero-arch" key={slide.art}><img src={`/products/${slide.art}.svg`} alt="" /></div>
        {product && (
          <Link className="hero-tag" to={`/product/${product.slug}`}>
            <span>{product.name}</span>
            <strong>{money(product.price)}</strong>
            <em>View piece</em>
          </Link>
        )}
      </div>
    </section>
  )
}
