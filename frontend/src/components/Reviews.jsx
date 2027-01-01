import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { api, useApi } from '../api'
import { useAccount } from '../account'
import { useToast } from '../toast'
import { ErrorNote, Loading, Stars } from './ui'

const date = new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium' })

function ReviewForm({ path, mine, onSaved }) {
  const toast = useToast()
  const [rating, setRating] = useState(mine?.rating || 0)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!rating) return setError('Choose a star rating')
    setSending(true)
    setError('')
    try {
      await api(`${path}/mine`, { method: 'PUT', body: { ...Object.fromEntries(new FormData(event.target)), rating } })
      toast('Your review has been saved')
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }
  async function remove() {
    try {
      await api(`${path}/mine`, { method: 'DELETE' })
      toast('Your review has been removed')
      onSaved()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="form review-form" onSubmit={submit}>
      <h3>{mine ? 'Your review' : 'Write a review'}</h3>
      <fieldset className="star-input">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= rating ? 'on' : ''}>
            <input type="radio" name="stars" value={n} checked={rating === n} onChange={() => setRating(n)} />
            <Star size={26} aria-hidden="true" /><span className="sr">{n} stars</span>
          </label>
        ))}
      </fieldset>
      <label>Title (optional)<input name="title" maxLength="100" defaultValue={mine?.title} /></label>
      <label>Review<textarea name="body" rows="4" required minLength="10" maxLength="1000" defaultValue={mine?.body} /></label>
      <ErrorNote>{error}</ErrorNote>
      <div className="row">
        <button type="submit" className="button" disabled={sending}>{sending ? 'Saving…' : mine ? 'Update review' : 'Post review'}</button>
        {mine && <button type="button" className="link danger" onClick={remove}>Delete review</button>}
      </div>
    </form>
  )
}

export default function Reviews({ slug, onChange }) {
  const { customer, ready } = useAccount()
  const path = `/products/${encodeURIComponent(slug)}/reviews`
  // The customer is part of the key so the form appears as soon as someone signs in.
  const { data, error, reload } = useApi(ready ? `${path}?viewer=${customer ? 'me' : 'guest'}` : null)
  const saved = () => { reload(); onChange() }

  return (
    <section id="reviews" className="section reviews">
      <div className="section-head"><h2>Reviews</h2></div>
      <ErrorNote>{error}</ErrorNote>
      {!data && !error && <Loading />}
      {data && (
        <div className={data.count ? 'reviews-layout' : 'reviews-layout empty'}>
          <div>
            {data.count > 0 && (
              <div className="rating-summary">
                <p><strong>{data.average}</strong><Stars value={data.average} count={data.count} /></p>
                {data.breakdown.map((b) => (
                  <div key={b.stars}><span>{b.stars} stars</span><progress max={data.count} value={b.count} aria-label={`${b.count} reviews with ${b.stars} stars`} /><small>{b.count}</small></div>
                ))}
              </div>
            )}
            {data.canReview ? <ReviewForm key={data.mine?.id || 'new'} path={path} mine={data.mine} onSaved={saved} /> : (
              <p className="hint">
                {customer ? 'You can review this once an order containing it has been delivered to you.' : <>Bought this? <Link className="link" to={`/account?next=${encodeURIComponent(`/product/${slug}#reviews`)}`}>Sign in</Link> to review it after delivery.</>}
              </p>
            )}
          </div>
          <ul className="review-list">
            {!data.count && <li className="hint">No reviews yet.</li>}
            {data.items.map((r) => (
              <li key={r.id}>
                <Stars value={r.rating} />
                {r.title && <h3>{r.title}</h3>}
                <p>{r.body}</p>
                <small>{r.author}, {date.format(new Date(r.createdAt))}. Verified purchase</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
