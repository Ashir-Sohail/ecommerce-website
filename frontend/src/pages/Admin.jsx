import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { ErrorNote, Loading } from '../components/ui'
import { AlertTriangle, FileText, LayoutDashboard, LogOut, MessageSquare, Package, ShoppingBag, Star, Store, Tags, UserRound, Users } from 'lucide-react'
import { Customers, Reviews } from '../components/admin/Moderation'
import Pages from '../components/admin/Pages'
import { Badge } from '../components/shadcn/badge'
import { Button } from '../components/shadcn/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/shadcn/card'
import { Input } from '../components/shadcn/input'
import { NativeSelect, NativeSelectOption } from '../components/shadcn/native-select'
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from '../components/shadcn/sidebar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/shadcn/table'
import { TooltipProvider } from '../components/shadcn/tooltip'
import { STORE_NAME, money } from '../config'
import { read, write } from '../storage'
import { COLORS, applyColor } from '../theme'
import './admin.css'

function PasswordField() {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password">
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
      <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label="Show password" title={visible ? 'Hide password' : 'Show password'}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  )
}

function Login({ onToken }) {
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    try {
      const { token } = await api('/admin/login', { method: 'POST', body: Object.fromEntries(new FormData(event.target)) })
      onToken(token)
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <main className="login">
      <aside className="login-art">
        <Link to="/" className="brand">{STORE_NAME}</Link>
        <div className="niches" aria-hidden="true">
          {['vase', 'lamp', 'jug'].map((art) => <div key={art}><img src={`/products/${art}.svg`} alt="" /></div>)}
        </div>
      </aside>
      <div className="login-panel">
        <form onSubmit={submit} className="form">
          <h1>Store admin</h1>
          <p className="hint">Sign in to manage orders and products.</p>
          <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required autoFocus /></label>
          <PasswordField />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" className="button block">Sign in</button>
          <Link className="link" to="/">Back to the store</Link>
        </form>
      </div>
    </main>
  )
}

// Loads admin data and signs out when the session has expired.
function useAdmin(path, call) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => call(path).then((d) => { setData(d); setError('') }).catch((e) => setError(e.message)), [path, call])
  useEffect(() => { load() }, [load])
  const run = async (action) => {
    setError('')
    try { await action(); await load(); return true } catch (e) { setError(e.message); return false }
  }
  return { data, error, run }
}

const STATUS_STYLES = {
  pending: 'bg-muted text-primary',
  confirmed: 'bg-muted text-foreground',
  shipped: 'bg-muted text-foreground',
  delivered: 'bg-primary text-primary-foreground',
  cancelled: 'bg-transparent border-destructive text-destructive',
}
const Status = ({ value }) => <Badge variant="outline" className={`capitalize ${STATUS_STYLES[value]}`}>{value}</Badge>
const Field = ({ label, className = '', children }) => <label className={`flex flex-col gap-1.5 text-sm font-medium ${className}`}>{label}{children}</label>
const TEXTAREA = 'w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
const Nothing = ({ children }) => (
  <div className="admin-empty">
    <svg className="admin-empty-art" viewBox="0 0 160 112" role="img" aria-label="An empty collection tray">
      <ellipse cx="80" cy="98" rx="52" ry="7" fill="var(--tint)" />
      <circle cx="80" cy="49" r="39" fill="var(--tint)" />
      <rect x="55" y="39" width="50" height="39" rx="5" fill="var(--surface)" stroke="var(--line)" strokeWidth="1.5" />
      <path d="M66 51h28M66 60h20" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      <path d="m104 24 2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="var(--brass)" />
      <circle cx="48" cy="30" r="2" fill="var(--brass)" opacity=".65" />
      <circle cx="115" cy="68" r="2.5" fill="var(--pine)" opacity=".35" />
    </svg>
    <p className="admin-empty-message">{children}</p>
  </div>
)

function Pager({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null
  return (
    <nav className="flex items-center justify-end gap-3" aria-label="Pages">
      <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
    </nav>
  )
}

function ConfirmDeleteDialog({ item, kind, pending, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (item && !dialog.open) dialog.showModal()
    else if (!item && dialog.open) dialog.close()
  }, [item])

  return (
    <dialog ref={dialogRef} className="admin-confirm-dialog" aria-labelledby="delete-dialog-title" onCancel={(event) => { event.preventDefault(); onCancel() }} onClick={(event) => { if (event.target === event.currentTarget) onCancel() }}>
      {item && (
        <div className="flex flex-col gap-4">
          <div className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive"><AlertTriangle size={23} /></div>
          <div className="flex flex-col gap-2">
            <h2 id="delete-dialog-title" className="text-xl font-semibold">Delete {kind === 'products' ? 'product' : 'category'}?</h2>
            <p className="text-sm text-muted-foreground">“{item.name}” will be permanently removed. This action cannot be undone.</p>
            <ErrorNote>{error}</ErrorNote>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Keep it</Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={onConfirm}>{pending ? 'Deleting…' : 'Delete'}</Button>
          </div>
        </div>
      )}
    </dialog>
  )
}

function Orders({ call, onChange }) {
  const [filter, setFilter] = useState({ status: '', q: '', page: 1 })
  const { data, error, run } = useAdmin(`/admin/orders?${new URLSearchParams(filter)}`, call)
  const move = async (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel ${order.orderNumber}? Stock will be returned.`)) return
    if (await run(() => call(`/admin/orders/${order.id}`, { method: 'PATCH', body: { status } }))) onChange()
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <NativeSelect aria-label="Filter by status" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })}>
          <NativeSelectOption value="">All orders</NativeSelectOption>
          {Object.keys(STATUS_STYLES).map((s) => <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>)}
        </NativeSelect>
        <form className="flex gap-2" role="search" onSubmit={(e) => { e.preventDefault(); setFilter({ ...filter, q: new FormData(e.target).get('q').trim(), page: 1 }) }}>
          <Input name="q" type="search" aria-label="Search orders" placeholder="Order number, name, email, phone" maxLength={80} className="w-72" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <Card className="py-2">
        <CardContent className="px-2">
          {!data ? <Loading /> : !data.items.length ? <Nothing>{filter.status || filter.q ? 'No orders match.' : 'No orders here yet.'}</Nothing> : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Order</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((o) => (
                  <TableRow key={o.id} className="align-top">
                    <TableCell className="font-medium">{o.orderNumber}</TableCell>
                    <TableCell className="min-w-56 whitespace-normal">
                      {o.customerName}
                      <span className="block text-muted-foreground">{o.phone}, {o.email}</span>
                      <span className="block text-muted-foreground">{o.address}, {o.city}</span>
                      {o.notes && <span className="block text-muted-foreground">Note: {o.notes}</span>}
                    </TableCell>
                    <TableCell className="min-w-40 whitespace-normal">{o.items.map((i) => <span key={i.id} className="block">{i.quantity} × {i.name}</span>)}</TableCell>
                    <TableCell>{money(o.total)}</TableCell>
                    <TableCell><Status value={o.status} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {o.nextStatuses.map((s) => <Button key={s} size="sm" variant={s === 'cancelled' ? 'ghost' : 'outline'} onClick={() => move(o, s)}>Mark {s}</Button>)}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Pager page={filter.page} pages={data?.pages} onChange={(page) => setFilter({ ...filter, page })} />
    </>
  )
}

function Messages({ call }) {
  const { data, error } = useAdmin('/admin/messages', call)
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold">Contact messages</h2>
        <p className="text-sm text-muted-foreground">Messages sent from the storefront contact form.</p>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {!data ? <Loading /> : !data.length ? <Card><CardContent><Nothing>No contact messages yet.</Nothing></CardContent></Card> : (
        <div className="grid gap-4">
          {data.map((message) => (
            <Card key={message.id}>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <CardTitle className="text-base">{message.name}</CardTitle>
                  <CardDescription className="break-all"><a className="text-primary underline-offset-4 hover:underline" href={`mailto:${message.email}`}>{message.email}</a></CardDescription>
                </div>
                <time className="shrink-0 text-right text-xs text-muted-foreground" dateTime={message.createdAt}>{new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(message.createdAt))}</time>
              </CardHeader>
              <CardContent><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.message}</p></CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}

function ImageField({ value, onChange, call }) {
  const [error, setError] = useState('')
  async function upload(event) {
    const file = event.target.files[0]
    if (!file) return
    const body = new FormData()
    body.append('image', file)
    try { onChange((await call('/admin/upload', { method: 'POST', body })).url); setError('') } catch (e) { setError(e.message) }
  }
  return (
    <>
      <Field label="Image link"><Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload below" /></Field>
      <Field label="Upload image (JPG, PNG, WebP, up to 3 MB)"><Input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></Field>
      {value && <img className="w-28 rounded-lg" src={value} alt="Preview" />}
      <ErrorNote>{error}</ErrorNote>
    </>
  )
}

const BLANK_PRODUCT = { name: '', slug: '', metaTitle: '', metaDescription: '', description: '', price: '', compareAtPrice: '', stock: 0, categoryId: '', image: '', images: [], featured: false, active: true }
const BLANK_CATEGORY = { name: '', description: '', image: '' }

function GalleryField({ value, onAdd, onRemove, call }) {
  const [error, setError] = useState('')
  async function upload(event) {
    const input = event.target
    const file = input.files[0]
    if (!file) return
    const body = new FormData()
    body.append('image', file)
    try { onAdd((await call('/admin/upload', { method: 'POST', body })).url); setError('') } catch (e) { setError(e.message) }
    input.value = ''
  }
  return (
    <>
      <Field label="More photos (up to 6, shown on the product page)">
        <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={value.length >= 6} />
      </Field>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {value.map((url, i) => (
            <div key={url} className="flex flex-col items-center gap-1">
              <img className="h-24 w-20 rounded-lg object-cover" src={url} alt={`Extra photo ${i + 1}`} />
              <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(url)}>Remove</Button>
            </div>
          ))}
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
    </>
  )
}

function Editor({ kind, call, categories, onChange }) {
  const isProduct = kind === 'products'
  const { data, error, run } = useAdmin(isProduct ? '/admin/products' : '/categories', call)
  const [form, setForm] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function save(event) {
    event.preventDefault()
    const body = isProduct
      ? { ...form, price: Number(form.price), stock: Number(form.stock), categoryId: Number(form.categoryId), compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null }
      : form
    const ok = await run(() => call(`/admin/${kind}${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body }))
    if (ok) { setForm(null); onChange() }
  }
  async function remove() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    const ok = await run(() => call(`/admin/${kind}/${deleteTarget.id}`, { method: 'DELETE' }))
    setDeleting(false)
    if (ok) { setDeleteTarget(null); onChange() }
  }
  const edit = (row) => setForm(Object.fromEntries(Object.keys(isProduct ? BLANK_PRODUCT : BLANK_CATEGORY).concat('id').map((k) => [k, row[k] ?? ''])))

  if (form) {
    return (
      <Card className="w-full">
        <CardHeader><CardTitle>{form.id ? 'Edit' : 'New'} {isProduct ? 'product' : 'category'}</CardTitle></CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={save}>
            <Field label="Name"><Input value={form.name} onChange={set('name')} required maxLength={isProduct ? 120 : 80} /></Field>
            <Field label="Description"><textarea className={TEXTAREA} rows="4" value={form.description} onChange={set('description')} required={isProduct} maxLength={isProduct ? 3000 : 300} /></Field>
            {isProduct && (
              <>
                <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/30 p-4">
                  <div>
                    <h3 className="font-semibold">Search engine preview</h3>
                    <p className="text-sm text-muted-foreground">Customize how this product appears in search results.</p>
                  </div>
                  <Field label="URL slug"><Input value={form.slug} onChange={set('slug')} placeholder="Auto-generated from product name" maxLength={90} /><span className="text-xs text-muted-foreground">Leave blank to generate it from the product name.</span></Field>
                  <Field label="SEO title"><Input value={form.metaTitle} onChange={set('metaTitle')} placeholder={form.name || 'Product name'} maxLength={70} /><span className="text-xs text-muted-foreground">Up to 70 characters.</span></Field>
                  <Field label="Meta description"><textarea className={TEXTAREA} rows="3" value={form.metaDescription} onChange={set('metaDescription')} placeholder={form.description || 'A short description for search results.'} maxLength={160} /><span className="text-xs text-muted-foreground">Up to 160 characters.</span></Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Price (PKR)"><Input type="number" min="1" step="1" value={form.price} onChange={set('price')} required /></Field>
                  <Field label="Original price, if on sale"><Input type="number" min="1" step="1" value={form.compareAtPrice ?? ''} onChange={set('compareAtPrice')} /></Field>
                  <Field label="Stock"><Input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required /></Field>
                  <Field label="Category">
                    <NativeSelect value={form.categoryId} onChange={set('categoryId')} required>
                      <NativeSelectOption value="">Choose one</NativeSelectOption>
                      {categories.map((c) => <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={set('featured')} />Show on the home page</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={set('active')} />Visible in the shop</label>
              </>
            )}
            <ImageField value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} call={call} />
            {isProduct && <GalleryField value={form.images || []} call={call}
              onAdd={(url) => setForm((f) => ({ ...f, images: [...(f.images || []), url] }))}
              onRemove={(url) => setForm((f) => ({ ...f, images: f.images.filter((u) => u !== url) }))} />}
            <ErrorNote>{error}</ErrorNote>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Button className="self-start" onClick={() => setForm(isProduct ? BLANK_PRODUCT : BLANK_CATEGORY)}>Add {isProduct ? 'product' : 'category'}</Button>
      <ErrorNote>{error}</ErrorNote>
      <Card className="py-2">
        <CardContent className="px-2">
          {!data ? <Loading /> : !data.length ? <Nothing>No {isProduct ? 'products' : 'categories'} found yet.</Nothing> : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Name</TableHead>{isProduct && <><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Visible</TableHead></>}<TableHead className="text-right">Actions</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    {isProduct && <><TableCell>{money(row.price)}</TableCell><TableCell className={row.stock <= 3 ? 'font-bold text-destructive' : ''}>{row.stock}</TableCell><TableCell>{row.active ? 'Yes' : 'No'}</TableCell></>}
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => edit(row)}>Edit</Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteTarget(row)}>Delete</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <ConfirmDeleteDialog item={deleteTarget} kind={kind} pending={deleting} error={error} onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </>
  )
}

function Overview({ stats, call }) {
  const products = useAdmin('/admin/products', call)
  const low = (products.data || []).filter((p) => p.active && p.stock <= 3)
  const cards = stats && [
    ['Delivered revenue', money(stats.revenue)],
    ['Orders', stats.orders],
    ['Waiting to confirm', stats.pending],
    ['Low stock products', stats.lowStock],
  ]
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards?.map(([label, value]) => (
          <Card key={label} className="gap-2">
            <CardHeader><CardDescription>{label}</CardDescription></CardHeader>
            <CardContent className="font-(family-name:--display) text-3xl">{value}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Running low</CardTitle><CardDescription>Visible products with 3 or fewer left.</CardDescription></CardHeader>
        <CardContent>
          <ErrorNote>{products.error}</ErrorNote>
          {!products.data ? <Loading /> : !low.length ? <Nothing>Everything is stocked.</Nothing> : (
            <Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="text-right">Left</TableHead></TableRow></TableHeader>
              <TableBody>{low.map((p) => <TableRow key={p.id}><TableCell>{p.name}</TableCell><TableCell className="text-right font-bold text-destructive">{p.stock}</TableCell></TableRow>)}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}

const SECTIONS = [
  ['overview', 'Overview', LayoutDashboard],
  ['orders', 'Orders', ShoppingBag],
  ['messages', 'Messages', MessageSquare],
  ['products', 'Products', Package],
  ['categories', 'Categories', Tags],
  ['pages', 'Pages', FileText],
  ['reviews', 'Reviews', Star],
  ['customers', 'Customers', Users],
  ['profile', 'Admin profile', UserRound],
]

function ColorPicker({ call }) {
  const [color, setColor] = useState(() => document.documentElement.dataset.color || 'pine')
  const [error, setError] = useState('')
  async function choose(id) {
    const previous = color
    setColor(id)
    applyColor(id)
    setError('')
    try {
      await call('/admin/settings', { method: 'PUT', body: { themeColor: id } })
    } catch (e) {
      setColor(previous)
      applyColor(previous)
      setError(e.message)
    }
  }
  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Store colour</SidebarGroupLabel>
      <div className="flex flex-wrap gap-2 px-2 py-1" role="group" aria-label="Store colour">
        {COLORS.map((c) => (
          <button key={c.id} type="button" onClick={() => choose(c.id)} aria-label={c.label} aria-pressed={color === c.id} title={c.label}
            className="size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-sidebar outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground"
            style={{ backgroundColor: c.swatch }} />
        ))}
      </div>
      <p className="px-2 text-xs text-muted-foreground">Changes the shop for all visitors.</p>
      <ErrorNote>{error}</ErrorNote>
    </SidebarGroup>
  )
}

function PagesSection({ call }) {
  const { data, error, run } = useAdmin('/admin/pages', call)
  return <Pages data={data} error={error} onSave={(page) => run(() => call(`/admin/pages/${page.slug}`, { method: 'PUT', body: page }))} />
}

function ReviewsSection({ call }) {
  const { data, error, run } = useAdmin('/admin/reviews', call)
  return <Reviews data={data} error={error} onDelete={(r) => run(() => call(`/admin/reviews/${r.id}`, { method: 'DELETE' }))} />
}

function CustomersSection({ call }) {
  const { data, error, run } = useAdmin('/admin/customers', call)
  const reset = async (customer) => {
    let password = ''
    await run(async () => { password = (await call(`/admin/customers/${customer.id}/password`, { method: 'POST' })).password })
    return password
  }
  return <Customers data={data} error={error} onReset={reset} />
}

function Profile({ call }) {
  const { data, error, run } = useAdmin('/admin/profile', call)
  const [username, setUsername] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saved, setSaved] = useState(false)
  const [validationError, setValidationError] = useState('')

  useEffect(() => { if (data) setUsername(data.username) }, [data])

  async function save(event) {
    event.preventDefault()
    setValidationError('')
    setSaved(false)
    if (newPassword && newPassword !== confirmPassword) {
      setValidationError('New passwords do not match.')
      return
    }
    const ok = await run(() => call('/admin/profile', {
      method: 'PUT',
      body: { username: username.trim(), currentPassword, newPassword },
    }))
    if (ok) {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setSaved(true)
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Admin profile</CardTitle>
        <CardDescription>Update the sign-in username or password for this store.</CardDescription>
      </CardHeader>
      <CardContent>
        {!data ? <><Loading /><ErrorNote>{error}</ErrorNote></> : (
          <form className="flex flex-col gap-4" onSubmit={save}>
            <Field label="Username"><Input value={username} onChange={(e) => { setUsername(e.target.value); setSaved(false) }} required minLength={2} maxLength={80} autoComplete="username" /></Field>
            <Field label="Current password"><Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" /></Field>
            <Field label="New password (leave blank to keep current)"><Input type="password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setSaved(false) }} minLength={8} maxLength={128} autoComplete="new-password" /></Field>
            <Field label="Confirm new password"><Input type="password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setSaved(false) }} minLength={8} maxLength={128} autoComplete="new-password" /></Field>
            <ErrorNote>{validationError || error}</ErrorNote>
            {saved && <p className="text-sm text-muted-foreground" role="status">Profile updated successfully.</p>}
            <Button type="submit" className="self-start" disabled={!currentPassword}>Save profile</Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

function Menu({ call, section, onSelect, pending, signOut }) {
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <span className="truncate px-2 py-2 font-(family-name:--display) text-2xl group-data-[collapsible=icon]:hidden">{STORE_NAME}</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {SECTIONS.map(([key, label, Icon]) => (
              <SidebarMenuItem key={key}>
                <SidebarMenuButton isActive={section === key} tooltip={label} onClick={() => { onSelect(key); setOpenMobile(false) }}>
                  <Icon /><span>{label}</span>
                </SidebarMenuButton>
                {key === 'orders' && pending > 0 && <SidebarMenuBadge>{pending}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <ColorPicker call={call} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="View store"><Link to="/"><Store /><span>View store</span></Link></SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Sign out" onClick={signOut}><LogOut /><span>Sign out</span></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

function Dashboard({ call, signOut }) {
  const [section, setSection] = useState('overview')
  const [visit, setVisit] = useState(0)
  const stats = useAdmin('/admin/stats', call)
  const categories = useAdmin('/categories', call)
  const reload = () => { stats.run(async () => {}); categories.run(async () => {}) }
  const select = (key) => { setSection(key); setVisit((v) => v + 1); reload() }
  const title = SECTIONS.find(([key]) => key === section)[1]
  return (
    <TooltipProvider>
      <SidebarProvider className="admin">
        <Menu call={call} section={section} onSelect={select} pending={stats.data?.pending} signOut={signOut} />
        <SidebarInset className="min-w-0">
          <header className="flex h-16 items-center gap-3 border-b border-border px-4">
            <SidebarTrigger />
            <h1 className="text-2xl">{title}</h1>
          </header>
          <div key={`${section}${visit}`} className="flex flex-col gap-4 p-4 md:p-6">
            <ErrorNote>{stats.error}</ErrorNote>
            {section === 'overview' && <Overview stats={stats.data} call={call} />}
            {section === 'orders' && <Orders call={call} onChange={reload} />}
            {section === 'messages' && <Messages call={call} />}
            {(section === 'products' || section === 'categories') && <Editor kind={section} call={call} categories={categories.data || []} onChange={reload} />}
            {section === 'pages' && <PagesSection call={call} />}
            {section === 'reviews' && <ReviewsSection call={call} />}
            {section === 'customers' && <CustomersSection call={call} />}
            {section === 'profile' && <Profile call={call} />}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export default function Admin() {
  const [token, setToken] = useState(() => read('adminToken', '', 'sessionStorage'))
  const update = useCallback((value) => { write('adminToken', value, 'sessionStorage'); setToken(value) }, [])
  useEffect(() => { document.title = `Admin | ${STORE_NAME}` }, [])
  const call = useCallback((path, options = {}) => api(path, { ...options, token }).catch((err) => {
    if (err.status === 401) update('')
    throw err
  }), [token, update])

  return token ? <Dashboard call={call} signOut={() => update('')} /> : <Login onToken={update} />
}
