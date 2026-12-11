import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getStoredSession } from '../services/api'

function getSavedUser() {
  const session = getStoredSession()
  return session.token ? session.user : null
}

function ProfileMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState(getSavedUser)

  const menuRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    let isMounted = true

    const refreshUser = async () => {
      const session = getStoredSession()

      if (!session.token) {
        if (isMounted) setUser(null)
        return
      }

      try {
        const response = await apiRequest('/api/auth/me')

        if (!isMounted) return

        session.storage?.setItem('user', JSON.stringify(response.data))
        setUser(response.data)
      } catch (error) {
        if (!isMounted) return

        if (error.status === 401 || error.status === 404) {
          session.storage?.removeItem('token')
          session.storage?.removeItem('user')
          setUser(null)
          return
        }

        setUser(session.user || null)
      }
    }

    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    const handleUserUpdate = () => refreshUser()

    refreshUser()

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('terrawear-user-updated', handleUserUpdate)

    return () => {
      isMounted = false
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('terrawear-user-updated', handleUserUpdate)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')

    window.dispatchEvent(new Event('terrawear-user-updated'))

    setUser(null)
    setIsOpen(false)
    navigate('/login', { replace: true })
  }

  const displayName = user?.name || user?.fullName || 'TerraWear Account'
  const email = user?.email || ''
  const settingsPath = user?.role === 'admin' ? '/admin/account' : '/account'

  return (
    <div className="relative flex items-center" ref={menuRef}>
      <button
        type="button"
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c3c8c1] text-[#424843] transition-colors hover:border-[#737972] hover:bg-[#efeee9] hover:text-[#1b1c19] focus:outline-none focus:ring-2 focus:ring-[#344b3a] focus:ring-offset-2 focus:ring-offset-[#f5f4ee]"
      >
        <span className="material-symbols-outlined text-[18px]">
          person
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-[60] mt-3 w-64 overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] text-[#1b1c19] shadow-lg"
        >
          <div className="border-b border-[#c3c8c1]/70 px-4 py-3">
            <p className="truncate text-sm font-semibold text-[#1e3425]">
              {displayName}
            </p>

            {email && (
              <p className="mt-0.5 truncate text-xs text-[#424843]">
                {email}
              </p>
            )}
          </div>

          <div className="p-2">
            {user ? (
              <>
                {user.role !== 'admin' && (
                  <Link
                    to="/orders"
                    role="menuitem"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-[#424843] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      local_shipping
                    </span>
                    <span>View Orders</span>
                  </Link>
                )}

                <Link
                  to={settingsPath}
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-[#424843] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    settings
                  </span>
                  <span>Account Settings</span>
                </Link>

                {user.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    role="menuitem"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-[#424843] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      dashboard
                    </span>
                    <span>Admin Dashboard</span>
                  </Link>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm text-[#424843] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    logout
                  </span>
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                state={{ from: '/shop' }}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-[#424843] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425]"
              >
                <span className="material-symbols-outlined text-[19px]">
                  login
                </span>
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ProfileMenu
