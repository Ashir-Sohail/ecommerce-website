import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check, Minus, Plus, Star, X } from 'lucide-react'
import { money } from '../config'

export const Loading = () => (
  <div className="loading-state state" role="status" aria-live="polite">
    <span className="loading-emblem" aria-hidden="true"><span>C</span></span>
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
    <span className={compareAtPrice > price ? 'price on-sale' : 'price'}>
      {money(price)}
      {compareAtPrice > price && <s aria-label={`was ${money(compareAtPrice)}`}>{money(compareAtPrice)}</s>}
    </span>
  )
}

export function Stars({ value, count }) {
  return (
    <span className="stars" role="img" aria-label={`Rated ${value} out of 5${count === undefined ? '' : ` from ${count} reviews`}`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= Math.round(value) ? 'on' : ''} aria-hidden="true" />)}
      {count !== undefined && <span aria-hidden="true">({count})</span>}
    </span>
  )
}

export function Quantity({ value, max, onChange, label }) {
  return (
    <div className="quantity" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease"><Minus size={14} /></button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase"><Plus size={14} /></button>
    </div>
  )
}

// Native modal dialog: it traps focus, closes on Escape and returns focus afterwards.
export function Dialog({ open, onClose, className, label, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className={className} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && children}
    </dialog>
  )
}

export const CloseButton = ({ onClick }) => (
  <button type="button" className="icon-button" onClick={onClick} aria-label="Close"><X size={20} /></button>
)

export function DeliveryProgress({ subtotal, freeShippingFrom }) {
  if (!freeShippingFrom) return null
  const remaining = freeShippingFrom - subtotal
  return (
    <div className="progress">
      <p>{remaining > 0 ? <>Add <strong>{money(remaining)}</strong> more for free delivery.</> : <><Check size={16} aria-hidden="true" /> Delivery is free on this order.</>}</p>
      <progress max={freeShippingFrom} value={Math.min(subtotal, freeShippingFrom)} aria-label="Progress to free delivery" />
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

const STEPS = [['pending', 'Placed'], ['confirmed', 'Confirmed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]

export function Timeline({ status }) {
  if (status === 'cancelled') return <p className="cancelled-note">This order was cancelled.</p>
  const current = STEPS.findIndex(([key]) => key === status)
  return (
    <ol className="timeline">
      {STEPS.map(([key, label], index) => (
        <li key={key} className={index <= current ? 'done' : ''} aria-current={index === current ? 'step' : undefined}>{label}</li>
      ))}
    </ol>
  )
}
