import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useApi } from '../api'
import ProductCard from '../components/ProductCard'
import { ErrorNote, Loading } from '../components/ui'
import { STORE_NAME } from '../config'

const slides = [
  { eyebrow: 'Objects for everyday rituals', title: 'Made for slow evenings', description: 'Stoneware, warm light and thoughtful details, chosen to be used every day.', art: 'lamp', action: 'Shop the collection', to: '/shop' },
  { eyebrow: 'The art of setting the table', title: 'Gather around well', description: 'Hand-finished ceramics and useful pieces made for meals that linger.', art: 'bowl', action: 'Explore ceramics', to: '/shop?category=ceramics' },
  { eyebrow: 'Comfort, thoughtfully considered', title: 'A softer place to land', description: 'Washed linen and tactile layers that make home feel a little more like you.', art: 'throw', action: 'Find your favourite', to: '/shop?category=textiles' },
]

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0)
  const [contactSending, setContactSending] = useState(false)
  const [contactSent, setContactSent] = useState(false)
  const [contactError, setContactError] = useState('')
  const categories = useApi('/categories')
  const featured = useApi('/products?featured=true&limit=4')
  useEffect(() => { document.title = `${STORE_NAME} | Home goods` }, [])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % slides.length), 5000)
    return () => window.clearInterval(timer)
  }, [])
  const slide = slides[activeSlide]
  const moveSlide = (direction) => setActiveSlide((current) => (current + direction + slides.length) % slides.length)

  async function sendMessage(event) {
    event.preventDefault()
    const form = event.currentTarget
    setContactSending(true)
    setContactSent(false)
    setContactError('')
    try {
      await api('/contact', { method: 'POST', body: Object.fromEntries(new FormData(form)) })
      form.reset()
      setContactSent(true)
    } catch (error) {
      setContactError(error.message)
    } finally {
      setContactSending(false)
    }
  }

  return (
    <>
      <section className="home-slider" aria-roledescription="carousel" aria-label="Featured collections">
        <div className="slider-copy" aria-live="polite" aria-atomic="true">
          <span className="slider-eyebrow">{slide.eyebrow}</span>
          <h1 key={slide.title}>{slide.title}</h1>
          <p>{slide.description}</p>
          <div className="row slider-actions">
            <Link className="button" to={slide.to}>{slide.action}</Link>
            <Link className="link" to="/shop?sort=newest">See what is new</Link>
          </div>
          <div className="slider-controls" aria-label="Choose featured slide">
            <button className="slider-arrow" type="button" onClick={() => moveSlide(-1)} aria-label="Previous slide">←</button>
            <div className="slider-dots">
              {slides.map((item, index) => <button key={item.title} type="button" className={index === activeSlide ? 'slider-dot active' : 'slider-dot'} onClick={() => setActiveSlide(index)} aria-label={`Show slide ${index + 1}: ${item.title}`} aria-current={index === activeSlide ? 'true' : undefined} />)}
            </div>
            <button className="slider-arrow" type="button" onClick={() => moveSlide(1)} aria-label="Next slide">→</button>
            <span className="slider-count">0{activeSlide + 1} <i>/</i> 0{slides.length}</span>
          </div>
        </div>
        <div className="slider-visual" key={slide.art}>
          <div className="slider-arch"><img src={`/products/${slide.art}.svg`} alt="" /></div>
          <span className="slider-visual-caption">Considered pieces, made for home</span>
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

      <section className="contact-section" aria-labelledby="contact-title">
        <div className="contact-intro">
          <span className="slider-eyebrow">We’re here to help</span>
          <h2 id="contact-title">Let’s talk about home.</h2>
          <p>Questions about a piece, an order, or finding the right thing for your space? Send us a note and we’ll get back to you.</p>
          <span className="contact-signoff">A thoughtful reply, from our team.</span>
        </div>
        <form className="contact-form" onSubmit={sendMessage} onChange={() => setContactSent(false)}>
          <div className="contact-fields">
            <label>Your name<input name="name" autoComplete="name" required minLength="2" maxLength="100" /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength="150" /></label>
          </div>
          <label className="contact-trap" aria-hidden="true">Website<input name="website" tabIndex="-1" autoComplete="off" /></label>
          <label>Your message<textarea name="message" rows="5" required minLength="10" maxLength="2000" placeholder="How can we help?" /></label>
          {contactError && <p className="contact-feedback error" role="alert">{contactError}</p>}
          {contactSent && <p className="contact-feedback success" role="status">Thanks for reaching out. Your message has been sent.</p>}
          <button className="button contact-submit" type="submit" disabled={contactSending}>{contactSending ? 'Sending…' : 'Send message'}</button>
        </form>
      </section>
    </>
  )
}
