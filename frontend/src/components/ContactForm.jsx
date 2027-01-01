import { useState } from 'react'
import { api } from '../api'

export default function ContactForm() {
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function send(event) {
    event.preventDefault()
    const form = event.currentTarget
    setSending(true)
    setSent(false)
    setError('')
    try {
      await api('/contact', { method: 'POST', body: Object.fromEntries(new FormData(form)) })
      form.reset()
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section id="contact" className="contact-section" aria-labelledby="contact-title">
      <div className="contact-intro">
        <h2 id="contact-title">Let’s talk about home.</h2>
        <p>Questions about a piece, an order, or finding the right thing for your space? Send us a note and we’ll get back to you.</p>
      </div>
      <form className="form contact-form" onSubmit={send} onChange={() => setSent(false)}>
        <div className="two">
          <label>Your name<input name="name" autoComplete="name" required minLength="2" maxLength="100" /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" required maxLength="150" /></label>
        </div>
        <label className="contact-trap" aria-hidden="true">Website<input name="website" tabIndex="-1" autoComplete="off" /></label>
        <label>Your message<textarea name="message" rows="5" required minLength="10" maxLength="2000" placeholder="How can we help?" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        {sent && <p className="success" role="status">Thanks for reaching out. Your message has been sent.</p>}
        <button className="button" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
      </form>
    </section>
  )
}
