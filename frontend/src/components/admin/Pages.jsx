// Admin editor for About us, FAQs and the refund policy.
import { useState } from 'react'
import { useToast } from '../../toast'
import { ErrorNote, Loading } from '../ui'
import { Button } from '../shadcn/button'
import { Card, CardContent } from '../shadcn/card'
import { Input } from '../shadcn/input'

const TEXTAREA = 'w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
const FIELD = 'flex flex-col gap-1.5 text-sm font-medium'

// Outlines only. Anything that is a business decision is left in [brackets],
// and the server refuses to publish until it has been filled in.
const STARTERS = {
  about: {
    body: `[Who you are and what you sell, in two or three sentences.]

## Our story
[When and why the store started.]

## Where we are
[City, and the areas you deliver to.]`,
  },
  faqs: {
    items: [
      { question: 'How can I pay?', answer: 'Cash on delivery. You pay when your order arrives.' },
      { question: 'How do I track my order?', answer: 'Open "Track an order" and enter your order number and email.' },
      { question: 'Can I cancel my order?', answer: 'If you have an account, you can cancel from it while the order is still pending. Otherwise, send us a message.' },
      { question: 'How long does delivery take?', answer: '[Number of working days, by area.]' },
    ],
  },
  'refund-policy': {
    body: `## Returns
You can ask for a return within [number] days of delivery. Items must be [condition].

## What cannot be returned
- [List the items]

## Refunds
We refund by [method] within [number] days of receiving the return. Return delivery is paid by [who pays].

## Damaged or wrong items
Contact us within [number] days with your order number and a photo.`,
  },
}

export default function Pages({ data, error, onSave }) {
  const [slug, setSlug] = useState('')
  // Unsaved edits are kept per page, so switching between pages does not lose them.
  const [drafts, setDrafts] = useState({})
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  if (!data) return <><Loading /><ErrorNote>{error}</ErrorNote></>
  const current = data.find((p) => p.slug === slug) || data[0]
  const form = drafts[current.slug] || current
  const faq = current.kind === 'faq'
  const empty = faq ? !form.items.length : !form.body

  const change = (patch) => { setDrafts({ ...drafts, [current.slug]: { ...form, ...patch } }) }
  const setItem = (index, patch) => change({ items: form.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
  const move = (index, step) => {
    const items = [...form.items]
    ;[items[index], items[index + step]] = [items[index + step], items[index]]
    change({ items })
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    const ok = await onSave(form)
    setBusy(false)
    if (!ok) return
    toast(`${form.title} page updated`)
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== current.slug)))
  }

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Page to edit">
        {data.map((p) => (
          <Button key={p.slug} type="button" variant={p.slug === current.slug ? 'default' : 'outline'} aria-pressed={p.slug === current.slug}
            onClick={() => { setSlug(p.slug) }}>
            {p.title}: {p.published ? 'published' : 'hidden'}{drafts[p.slug] ? ', unsaved' : ''}
          </Button>
        ))}
      </div>
      <Card>
        <CardContent>
          <form className="flex max-w-3xl flex-col gap-4" onSubmit={save}>
            <label className={FIELD}>Title<Input value={form.title} onChange={(e) => change({ title: e.target.value })} required maxLength={100} /></label>
            {empty && STARTERS[current.slug] && (
              <Button type="button" variant="outline" className="self-start" onClick={() => change(STARTERS[current.slug])}>Start from an outline</Button>
            )}
            {faq ? (
              <>
                {form.items.map((item, i) => (
                  <fieldset key={i} className="flex flex-col gap-2 rounded-xl border border-border p-4">
                    <label className={FIELD}>Question {i + 1}<Input value={item.question} onChange={(e) => setItem(i, { question: e.target.value })} required maxLength={200} /></label>
                    <label className={FIELD}>Answer<textarea className={TEXTAREA} rows="3" value={item.answer} onChange={(e) => setItem(i, { answer: e.target.value })} required maxLength={1000} /></label>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" disabled={i === 0} onClick={() => move(i, -1)}>Move up</Button>
                      <Button type="button" variant="ghost" size="sm" disabled={i === form.items.length - 1} onClick={() => move(i, 1)}>Move down</Button>
                      <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => change({ items: form.items.filter((_, n) => n !== i) })}>Remove</Button>
                    </div>
                  </fieldset>
                ))}
                <Button type="button" variant="outline" className="self-start" disabled={form.items.length >= 30} onClick={() => change({ items: [...form.items, { question: '', answer: '' }] })}>Add question</Button>
              </>
            ) : (
              <label className={FIELD}>Text
                <textarea className={TEXTAREA} rows="16" value={form.body} onChange={(e) => change({ body: e.target.value })} maxLength={10000} />
                <span className="text-xs font-normal text-muted-foreground">Leave a blank line between paragraphs. Start a line with "## " for a heading, or "- " for a list.</span>
              </label>
            )}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => change({ published: e.target.checked })} />Published: shown in the shop footer</label>
            <ErrorNote>{error}</ErrorNote>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
              {current.published && <a className="text-sm underline" href={`/${current.slug}`} target="_blank" rel="noreferrer">View page</a>}
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
