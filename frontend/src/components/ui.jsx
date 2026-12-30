import { Link } from 'react-router-dom'
import { money } from '../config'

export const Loading = () => (
  <div className="loading-state state" role="status" aria-live="polite">
    <span className="loading-emblem" aria-hidden="true"><span>C</span></span>
    <span className="loading-caption" aria-hidden="true">Preparing your space</span>
    <span className="sr">Loading…</span>
  </div>
)
export const ErrorNote = ({ children }) => (children ? <p className="error" role="alert">{children}</p> : null)

export function Empty({ title, action, to = '/shop', children }) {
  return (
    <div className="state">
      <h2>{title}</h2>
      {children}
      {action && <Link className="button" to={to}>{action}</Link>}
    </div>
  )
}

export function Price({ price, compareAtPrice }) {
  return (
    <span className="price">
      {money(price)}
      {compareAtPrice > price && <s aria-label={`was ${money(compareAtPrice)}`}>{money(compareAtPrice)}</s>}
    </span>
  )
}

export function Quantity({ value, max, onChange, label }) {
  return (
    <div className="quantity" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease">−</button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase">+</button>
    </div>
  )
}

export function Summary({ subtotal, shipping, total }) {
  return (
    <dl className="summary">
      <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      <div><dt>Delivery</dt><dd>{shipping ? money(shipping) : 'Free'}</dd></div>
      <div className="summary-total"><dt>Total</dt><dd>{money(total)}</dd></div>
    </dl>
  )
}
