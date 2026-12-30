import { useEffect, useState } from 'react'

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  const isForm = body instanceof FormData
  const headers = {}
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`/api${path}`, {
    method, signal, headers, body: isForm ? body : body && JSON.stringify(body),
  })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw Object.assign(new Error(data?.message || 'The store is not responding. Try again.'), { status: res.status })
  return data
}

// Loads a GET endpoint and ignores answers that arrive after the path changed.
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: '' })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: '' }))
      .catch((err) => err.name !== 'AbortError' && setState({ path, data: null, error: err.message }))
    return () => controller.abort()
  }, [path, version])
  const current = state.path === path
  return {
    data: current ? state.data : null,
    error: current ? state.error : '',
    loading: !current,
    reload: () => setVersion((v) => v + 1),
  }
}
