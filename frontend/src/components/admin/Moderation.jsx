// Admin sections for product reviews and customer accounts.
import { useState } from 'react'
import { ErrorNote, Loading } from '../ui'
import { Button } from '../shadcn/button'
import { Card, CardContent } from '../shadcn/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../shadcn/table'

const day = (value) => new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium' }).format(new Date(value))
const None = ({ children }) => <p className="p-6 text-center text-sm text-muted-foreground">{children}</p>

export function Reviews({ data, error, onDelete }) {
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <Card className="py-2">
        <CardContent className="px-2">
          {!data ? <Loading /> : !data.length ? <None>No reviews yet.</None> : (
            <Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Customer</TableHead><TableHead>Review</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.map((r) => (
                  <TableRow key={r.id} className="align-top">
                    <TableCell className="min-w-40 whitespace-normal font-medium">{r.product.name}</TableCell>
                    <TableCell className="whitespace-normal">{r.customer.name}<span className="block text-muted-foreground">{r.customer.email}</span></TableCell>
                    <TableCell className="min-w-64 whitespace-normal">
                      <span className="block font-medium">{r.rating} of 5{r.title && `: ${r.title}`}</span>
                      <span className="block break-words">{r.body}</span>
                      <span className="block text-muted-foreground">{day(r.createdAt)}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => window.confirm('Delete this review? This cannot be undone.') && onDelete(r)}>Delete</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}

export function Customers({ data, error, onReset }) {
  const [issued, setIssued] = useState(null)
  async function reset(customer) {
    if (!window.confirm(`Set a temporary password for ${customer.name}? Their current password stops working and they are signed out.`)) return
    const password = await onReset(customer)
    if (password) setIssued({ email: customer.email, password })
  }
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {issued && (
        <Card>
          <CardContent role="status">
            Temporary password for <strong>{issued.email}</strong>: <code className="select-all rounded bg-muted px-2 py-1">{issued.password}</code>
            <p className="pt-2 text-sm text-muted-foreground">Send it to the customer now; it is not shown again. Check you are talking to the account owner first.</p>
          </CardContent>
        </Card>
      )}
      <Card className="py-2">
        <CardContent className="px-2">
          {!data ? <Loading /> : !data.length ? <None>No customer accounts yet.</None> : (
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>City</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.email}</TableCell>
                    <TableCell>{c.phone || 'Not given'}</TableCell>
                    <TableCell>{c.city || 'Not given'}</TableCell>
                    <TableCell>{day(c.createdAt)}</TableCell>
                    <TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => reset(c)}>Temporary password</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}
