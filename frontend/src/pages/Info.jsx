// About us, FAQs and the refund policy. The text is written in the admin, as plain text:
// a line starting "## " is a heading and lines starting "- " are a list.
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useApi } from '../api'
import { Empty, ErrorNote, Loading } from '../components/ui'
import { STORE_NAME } from '../config'

// Turns the text into elements. Nothing is read as HTML.
function format(body) {
  const blocks = []
  let open = null
  for (const line of body.split('\n').map((l) => l.trim())) {
    const type = !line ? null : line.startsWith('## ') ? 'h2' : line.startsWith('- ') ? 'ul' : 'p'
    const text = type === 'h2' ? line.slice(3) : type === 'ul' ? line.slice(2) : line
    if (open && open.type === type && type !== 'h2') open.lines.push(text)
    else {
      open = type && { type, lines: [text] }
      if (open) blocks.push(open)
    }
  }
  return blocks.map(({ type, lines }, i) => {
    if (type === 'h2') return <h2 key={i}>{lines[0]}</h2>
    if (type === 'ul') return <ul key={i}>{lines.map((l, n) => <li key={n}>{l}</li>)}</ul>
    return <p key={i}>{lines.join('\n')}</p>
  })
}

export default function Info() {
  const { slug } = useParams()
  const { data, error, loading } = useApi(`/pages/${encodeURIComponent(slug)}`)
  useEffect(() => { if (data) document.title = `${data.title} | ${STORE_NAME}` }, [data])

  if (loading) return <Loading />
  if (!data) {
    return (
      <div className="wrap page">
        {error === 'Page not found' ? <Empty title="This page does not exist" action="Go to the shop" /> : <ErrorNote>{error}</ErrorNote>}
      </div>
    )
  }
  return (
    <article className="wrap page info">
      <header className="page-head"><h1>{data.title}</h1></header>
      {data.kind === 'faq'
        ? data.items.map((item, i) => (
          <details key={`${slug}${i}`} className="faq">
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))
        : format(data.body)}
    </article>
  )
}
