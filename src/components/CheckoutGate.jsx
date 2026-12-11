import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, getStoredSession } from '../services/api'

function clearStoredSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
}

function CheckoutGate({ children }) {
  const [status, setStatus] = useState('checking')
  const [error, setError] = useState('')

  const verifySession = useCallback(async () => {
    const session = getStoredSession()

    if (!session.token) {
      setStatus('guest')
      setError('')
      return
    }

    setStatus('checking')
    setError('')

    try {
      const response = await apiRequest('/api/auth/me')
      session.storage?.setItem('user', JSON.stringify(response.data))
      setStatus('authenticated')
    } catch (requestError) {
      if (requestError.status === 401 || requestError.status === 404) {
        clearStoredSession()
        window.dispatchEvent(new Event('terrawear-user-updated'))
        setStatus('guest')
      } else {
        setError(requestError.message || 'Unable to verify your account.')
        setStatus('error')
      }
    }
  }, [])

  useEffect(() => {
    verifySession()
  }, [verifySession])

  if (status === 'checking') {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#f5f4ee] px-5">
        <p className="text-sm text-[#737972]">Checking your account...</p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#f5f4ee] px-5 py-12">
        <section className="w-full max-w-md rounded-xl border border-[#c3c8c1] bg-[#fbf9f4] p-7 text-center sm:p-9">
          <span className="material-symbols-outlined text-4xl text-[#805900]">
            cloud_off
          </span>
          <h1 className="mt-4 text-xl font-semibold text-[#1e3425]">
            We couldn't verify your account
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#596158]">{error}</p>
          <button
            type="button"
            onClick={verifySession}
            className="mt-6 w-full rounded-md bg-[#344b3a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
          >
            Try Again
          </button>
          <Link
            to="/cart"
            className="mt-4 inline-flex text-sm font-medium text-[#54624f] hover:text-[#1e3425] hover:underline"
          >
            Return to Shopping Bag
          </Link>
        </section>
      </main>
    )
  }

  if (status === 'guest') {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#f5f4ee] px-5 py-12">
        <section className="w-full max-w-md rounded-xl border border-[#c3c8c1] bg-[#fbf9f4] p-7 text-center sm:p-9">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#c3c8c1] bg-white">
            <span className="material-symbols-outlined text-2xl text-[#344b3a]">
              person
            </span>
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
            Your TerraWear Account
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1e3425]">
            Sign in to continue
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#596158]">
            You need an account before you can check out or place an order. Sign in to your existing account or create a new one to continue.
          </p>
          <p className="mt-3 text-xs leading-5 text-[#737972]">
            Your shopping bag will be kept while you sign in or register.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <Link
              to="/login"
              state={{ from: '/checkout' }}
              className="inline-flex w-full items-center justify-center rounded-md bg-[#344b3a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              state={{ from: '/checkout' }}
              className="inline-flex w-full items-center justify-center rounded-md border border-[#344b3a] bg-white px-5 py-3 text-sm font-semibold text-[#344b3a] transition-colors hover:bg-[#efeee9]"
            >
              Create an Account
            </Link>
          </div>
          <Link
            to="/cart"
            className="mt-6 inline-flex text-sm font-medium text-[#54624f] hover:text-[#1e3425] hover:underline"
          >
            Return to Shopping Bag
          </Link>
        </section>
      </main>
    )
  }

  return children
}

export default CheckoutGate
