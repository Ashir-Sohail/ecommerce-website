import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

const AccountContext = createContext(null)
export const useAccount = () => useContext(AccountContext)

export function AccountProvider({ children }) {
  const [customer, setCustomer] = useState(null)
  const [ready, setReady] = useState(false)

  // Asks the server who is signed in; the session cookie is not readable from here.
  const reload = useCallback(() => api('/account/me')
    .then((data) => setCustomer(data.customer))
    .catch(() => setCustomer(null))
    .finally(() => setReady(true)), [])
  useEffect(() => { reload() }, [reload])

  const value = useMemo(() => {
    const signIn = (path) => async (body) => {
      const data = await api(path, { method: 'POST', body })
      setCustomer(data.customer)
    }
    return {
      customer,
      ready,
      reload,
      setCustomer,
      login: signIn('/account/login'),
      register: signIn('/account/register'),
      logout: async () => {
        await api('/account/logout', { method: 'POST' })
        setCustomer(null)
      },
    }
  }, [customer, ready, reload])

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}
