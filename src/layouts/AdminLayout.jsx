import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/terrawear-logo.svg'
import { apiRequest, getStoredSession } from '../services/api'

const navigation = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
  { label: 'Products', path: '/admin/products', icon: 'inventory_2' },
  { label: 'Inventory', path: '/admin/inventory', icon: 'warehouse' },
  { label: 'Orders', path: '/admin/orders', icon: 'receipt_long' },
  { label: 'Customers', path: '/admin/customers', icon: 'group' },
]

function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [checkingAccess, setCheckingAccess] = useState(true)
  const [accessError, setAccessError] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    let isMounted = true

    const verifyAdmin = async () => {
      const session = getStoredSession()

      if (!session.token) {
        navigate('/login', { replace: true, state: { from: location.pathname } })
        return
      }

      try {
        const response = await apiRequest('/api/auth/me')

        if (!isMounted) return

        session.storage.setItem('user', JSON.stringify(response.data))

        if (response.data.role !== 'admin') {
          navigate('/shop', { replace: true })
          return
        }

        setUser(response.data)
        setAccessError('')
      } catch (error) {
        if (!isMounted) return

        setAccessError(error.message || 'Unable to verify administrator access.')

        if (error.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      } finally {
        if (isMounted) setCheckingAccess(false)
      }
    }

    verifyAdmin()

    return () => {
      isMounted = false
    }
  }, [navigate])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    window.dispatchEvent(new Event('terrawear-user-updated'))
    navigate('/login', { replace: true })
  }

  const renderNavigationLinks = (onNavigate) => navigation.map((item) => (
    <NavLink
      key={item.path}
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-[#e9eee7] text-[#1e3425]'
            : 'text-[#596158] hover:bg-[#efeee9] hover:text-[#1e3425]'
        }`
      }
    >
      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
      {item.label}
    </NavLink>
  ))

  const renderAdminActions = (onNavigate) => (
    <>
      <Link
        to="/admin/account"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#596158] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
      >
        <span className="material-symbols-outlined text-[20px]">settings</span>
        Account Settings
      </Link>

      <Link
        to="/shop"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#596158] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
      >
        <span className="material-symbols-outlined text-[20px]">storefront</span>
        View Storefront
      </Link>

      <button
        type="button"
        onClick={() => {
          onNavigate?.()
          handleLogout()
        }}
        className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium text-[#596158] transition-colors hover:bg-[#fff0ee] hover:text-[#a52b2b]"
      >
        <span className="material-symbols-outlined text-[20px]">logout</span>
        Sign Out
      </button>
    </>
  )

  if (checkingAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f4ee] px-6 text-sm text-[#737972]">
        Verifying administrator access...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f4ee] px-6">
        <div className="max-w-md rounded-lg border border-[#c3c8c1] bg-white p-6 text-center">
          <span className="material-symbols-outlined text-3xl text-[#ba1a1a]">lock</span>
          <h1 className="mt-2 text-lg font-semibold text-[#1e3425]">Administrator access required</h1>
          <p className="mt-2 text-sm text-[#737972]">{accessError || 'Your account cannot access the administration area.'}</p>
          <Link to="/shop" className="mt-5 inline-flex rounded-md bg-[#344b3a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e3425]">
            Return to Store
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#1b1c19] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 self-start overflow-y-auto border-r border-[#c3c8c1] bg-[#fbf9f4] lg:flex lg:flex-col">
        <div className="flex h-20 items-center border-b border-[#c3c8c1]/70 px-6">
          <Link to="/admin/dashboard" aria-label="TerraWear Admin Dashboard">
            <img src={logo} alt="TerraWear" className="h-9 w-auto object-contain" />
          </Link>
        </div>

        <div className="px-5 pb-3 pt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737972]">Store administration</p>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Admin navigation">
          {renderNavigationLinks()}
        </nav>

        <div className="border-t border-[#c3c8c1]/70 p-4">
          {renderAdminActions()}
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="relative border-b border-[#c3c8c1] bg-[#fbf9f4]">
          <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close admin navigation' : 'Open admin navigation'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#c3c8c1] text-[#344b3a] transition-colors hover:bg-[#efeee9] lg:hidden"
              >
                <span className="material-symbols-outlined">
                  {mobileMenuOpen ? 'close' : 'menu'}
                </span>
              </button>

              <div className="min-w-0">
                <p className="text-xs font-medium text-[#737972]">TerraWear</p>
                <p className="truncate text-sm font-semibold text-[#1e3425]">Store Administration</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link to="/shop" className="hidden items-center gap-1.5 rounded-md border border-[#c3c8c1] px-3 py-2 text-xs font-semibold text-[#344b3a] transition-colors hover:bg-[#efeee9] sm:inline-flex">
                <span className="material-symbols-outlined text-[17px]">storefront</span>
                View Storefront
              </Link>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#c3c8c1] bg-[#e9eee7] text-sm font-semibold text-[#1e3425]">
                {(user.name || 'A').trim().charAt(0).toUpperCase()}
              </div>
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[180px] truncate text-sm font-semibold text-[#1e3425]">{user.name}</p>
                <p className="text-xs text-[#737972]">Administrator</p>
              </div>
              <button type="button" onClick={handleLogout} aria-label="Sign out" className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#596158] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425] lg:hidden">
                <span className="material-symbols-outlined">logout</span>
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="absolute left-0 right-0 top-full z-50 border-b border-[#c3c8c1] bg-[#fbf9f4] px-3 py-3 shadow-lg lg:hidden">
              <div className="mb-2 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737972]">Store administration</p>
                <p className="mt-1 text-sm font-semibold text-[#1e3425]">{user.name}</p>
              </div>
              <nav className="space-y-1" aria-label="Mobile admin navigation">
                {renderNavigationLinks(() => setMobileMenuOpen(false))}
              </nav>
              <div className="mt-3 border-t border-[#c3c8c1]/70 pt-3">
                {renderAdminActions(() => setMobileMenuOpen(false))}
              </div>
            </div>
          )}

        </header>

        <main className="min-h-[calc(100vh-72px)] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
