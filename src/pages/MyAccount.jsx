
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getStoredSession } from '../services/api'

const inputClass =
  'w-full rounded-md border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a] disabled:cursor-not-allowed disabled:bg-[#f5f4ee] disabled:text-[#737972]'

const labelClass =
  'mb-1.5 block text-sm font-medium text-[#424843]'

const emptyAddress = {
  label: '',
  recipientName: '',
  streetAddress: '',
  apartment: '',
  city: '',
  state: '',
  postalCode: '',
  phone: '',
  isDefault: false,
}

const menuItems = [
  {
    id: 'details',
    label: 'Personal Details',
    icon: 'person',
  },
  {
    id: 'orders',
    label: 'Order History',
    icon: 'receipt_long',
  },
  {
    id: 'addresses',
    label: 'Saved Addresses',
    icon: 'location_on',
  },
]

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (date) => {
  if (!date) return 'Date unavailable'

  return new Date(date).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const paymentLabel = (method) => {
  const methods = {
    cash_on_delivery: 'Cash on Delivery',
    gcash: 'GCash',
    maya: 'Maya',
    bank_transfer: 'Bank Transfer',
  }

  return methods[method] || 'Not specified'
}

const statusClass = (status) => {
  const value = String(status || '').toLowerCase()

  if (value === 'completed' || value === 'shipped') {
    return 'border-[#c3d5bc] bg-[#d5e4cb] text-[#1e3425]'
  }

  if (value === 'cancelled') {
    return 'border-[#e7b6b2] bg-[#ffdad6] text-[#93000a]'
  }

  return 'border-[#c3c8c1] bg-[#efeee9] text-[#424843]'
}

function MyAccount() {
  const navigate = useNavigate()

  const [account, setAccount] = useState(
    () => getStoredSession().user || {}
  )

  const [activeSection, setActiveSection] = useState('details')
  const [isLoadingAccount, setIsLoadingAccount] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const [addresses, setAddresses] = useState([])
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false)
  const [addressError, setAddressError] = useState('')
  const [addressMessage, setAddressMessage] = useState('')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState(null)
  const [addressForm, setAddressForm] = useState(emptyAddress)
  const [isSavingAddress, setIsSavingAddress] = useState(false)

  const [orders, setOrders] = useState([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState(null)

  const clearSession = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    window.dispatchEvent(new Event('terrawear-user-updated'))
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    let isMounted = true

    const loadAccount = async () => {
      const session = getStoredSession()

      if (!session.token) {
        navigate('/login', { replace: true })
        setIsLoadingAccount(false)
        return
      }

      try {
        setLoadError('')

        const response = await apiRequest('/api/auth/me')

        if (!isMounted) return

        const user = response.data || {}

        setAccount(user)
        setFullName(user.name || '')
        setEmail(user.email || '')

        session.storage.setItem('user', JSON.stringify(user))
      } catch (error) {
        if (!isMounted) return

        if (error.status === 401 || error.status === 404) {
          clearSession()
          return
        }

        setLoadError(error.message || 'Unable to load your account.')
      } finally {
        if (isMounted) {
          setIsLoadingAccount(false)
        }
      }
    }

    loadAccount()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (activeSection !== 'addresses') return

    let isMounted = true

    const loadAddresses = async () => {
      setIsLoadingAddresses(true)
      setAddressError('')

      try {
        const response = await apiRequest('/api/account/addresses')

        if (isMounted) {
          setAddresses(response.data?.addresses || [])
        }
      } catch (error) {
        if (isMounted) {
          if (error.status === 401) {
            clearSession()
            return
          }

          setAddressError(
            error.message || 'Unable to load saved addresses.'
          )
        }
      } finally {
        if (isMounted) {
          setIsLoadingAddresses(false)
        }
      }
    }

    loadAddresses()

    return () => {
      isMounted = false
    }
  }, [activeSection])

  useEffect(() => {
    if (activeSection !== 'orders') return

    let isMounted = true

    const loadOrders = async () => {
      setIsLoadingOrders(true)
      setOrdersError('')

      try {
        const response = await apiRequest('/api/account/orders')

        if (isMounted) {
          setOrders(response.data?.orders || [])
        }
      } catch (error) {
        if (isMounted) {
          if (error.status === 401) {
            clearSession()
            return
          }

          setOrdersError(
            error.message || 'Unable to load your order history.'
          )
        }
      } finally {
        if (isMounted) {
          setIsLoadingOrders(false)
        }
      }
    }

    loadOrders()

    return () => {
      isMounted = false
    }
  }, [activeSection])

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setProfileMessage('')
    setProfileError('')

    if (!fullName.trim() || !email.trim()) {
      setProfileError('Please complete your name and email address.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(email.trim())) {
      setProfileError('Please provide a valid email address.')
      return
    }

    try {
      setIsSavingProfile(true)

      const response = await apiRequest('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
        }),
      })

      const updatedUser = response.data

      setAccount((current) => ({
        ...current,
        ...updatedUser,
      }))

      setFullName(updatedUser.name || '')
      setEmail(updatedUser.email || '')

      const session = getStoredSession()

      if (session.storage) {
        session.storage.setItem('user', JSON.stringify(updatedUser))
      }

      window.dispatchEvent(new Event('terrawear-user-updated'))

      setProfileMessage(
        response.message || 'Your personal details have been updated.'
      )
    } catch (error) {
      if (error.status === 401) {
        clearSession()
        return
      }

      setProfileError(error.message || 'Unable to update your profile.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setPasswordMessage('')
    setPasswordError('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please complete all password fields.')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('Your new password must be at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Your new passwords do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        'Your new password must be different from your current password.'
      )
      return
    }

    try {
      setIsUpdatingPassword(true)

      const response = await apiRequest('/api/auth/me/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      })

      setPasswordMessage(
        response.message || 'Password updated successfully!'
      )

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowCurrentPassword(false)
      setShowNewPassword(false)
      setShowConfirmPassword(false)
    } catch (error) {
      if (
        error.status === 401 &&
        error.message === 'Invalid or expired authentication token.'
      ) {
        clearSession()
        return
      }

      setPasswordError(error.message || 'Unable to update your password.')
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  const openNewAddressForm = () => {
    setEditingAddressId(null)
    setAddressForm({
      ...emptyAddress,
      recipientName: account.name || '',
      phone: account.phone || '',
      isDefault: addresses.length === 0,
    })
    setAddressMessage('')
    setAddressError('')
    setShowAddressForm(true)
  }

  const openEditAddressForm = (address) => {
    setEditingAddressId(address._id)
    setAddressForm({
      label: address.label || '',
      recipientName: address.recipientName || '',
      streetAddress: address.streetAddress || '',
      apartment: address.apartment || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      phone: address.phone || '',
      isDefault: Boolean(address.isDefault),
    })
    setAddressMessage('')
    setAddressError('')
    setShowAddressForm(true)
  }

  const closeAddressForm = () => {
    setShowAddressForm(false)
    setEditingAddressId(null)
    setAddressForm(emptyAddress)
    setAddressError('')
  }

  const handleAddressFieldChange = (event) => {
    const { name, value, checked, type } = event.target

    setAddressForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleAddressSubmit = async (event) => {
    event.preventDefault()
    setAddressMessage('')
    setAddressError('')

    try {
      setIsSavingAddress(true)

      const path = editingAddressId
        ? `/api/account/addresses/${editingAddressId}`
        : '/api/account/addresses'

      const response = await apiRequest(path, {
        method: editingAddressId ? 'PUT' : 'POST',
        body: JSON.stringify(addressForm),
      })

      setAddresses(response.data?.addresses || [])
      setAddressMessage(response.message || 'Address saved successfully!')
      closeAddressForm()
    } catch (error) {
      if (error.status === 401) {
        clearSession()
        return
      }

      setAddressError(error.message || 'Unable to save this address.')
    } finally {
      setIsSavingAddress(false)
    }
  }

  const handleSetDefaultAddress = async (addressId) => {
    setAddressError('')
    setAddressMessage('')

    try {
      const response = await apiRequest(
        `/api/account/addresses/${addressId}/default`,
        {
          method: 'PATCH',
        }
      )

      setAddresses(response.data?.addresses || [])
      setAddressMessage(response.message || 'Default address updated.')
    } catch (error) {
      if (error.status === 401) {
        clearSession()
        return
      }

      setAddressError(error.message || 'Unable to update the default address.')
    }
  }

  const handleRemoveAddress = async (addressId) => {
    const confirmed = window.confirm(
      'Are you sure you want to remove this saved address?'
    )

    if (!confirmed) return

    setAddressError('')
    setAddressMessage('')

    try {
      const response = await apiRequest(
        `/api/account/addresses/${addressId}`,
        {
          method: 'DELETE',
        }
      )

      setAddresses(response.data?.addresses || [])
      setAddressMessage(response.message || 'Address removed successfully.')
    } catch (error) {
      if (error.status === 401) {
        clearSession()
        return
      }

      setAddressError(error.message || 'Unable to remove this address.')
    }
  }

  const handleDeleteAccount = async (event) => {
    event.preventDefault()
    setDeleteError('')

    if (!deletePassword) {
      setDeleteError('Please enter your current password.')
      return
    }

    try {
      setIsDeletingAccount(true)

      const response = await apiRequest('/api/auth/me', {
        method: 'DELETE',
        body: JSON.stringify({
          currentPassword: deletePassword,
        }),
      })

      localStorage.removeItem('token')
      localStorage.removeItem('user')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')

      window.dispatchEvent(new Event('terrawear-user-updated'))

      navigate('/login', {
        replace: true,
        state: { message: response.message },
      })
    } catch (error) {
      if (
        error.status === 401 &&
        error.message === 'Invalid or expired authentication token.'
      ) {
        clearSession()
        return
      }

      setDeleteError(error.message || 'Unable to delete your account.')
    } finally {
      setIsDeletingAccount(false)
    }
  }

  const nameForDisplay = account.name || 'TerraWear Customer'
  const emailForDisplay = account.email || ''
  const initials = nameForDisplay
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const activeMenuItem = menuItems.find(
    (item) => item.id === activeSection
  )

  return (
    <main className="min-h-screen w-full bg-[#f5f4ee] px-4 py-8 text-[#1b1c19] sm:px-6 md:py-12 lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="flex flex-col gap-6 lg:col-span-4 xl:col-span-3">
          <section className="rounded-lg border border-[#c3c8c1] bg-white p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#c3c8c1] bg-[#d5e4cb] text-lg font-semibold text-[#1e3425]">
                {initials || 'TW'}
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-[#1b1c19]">
                  {isLoadingAccount ? 'Loading account...' : nameForDisplay}
                </h2>

                <p className="truncate text-sm text-[#424843]">
                  {emailForDisplay}
                </p>

                <p className="mt-1 text-xs font-medium text-[#54624f]">
                  TerraWear Member
                </p>
              </div>
            </div>
          </section>

          <nav
            aria-label="Account Navigation"
            className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-white"
          >
            {menuItems.map((item) => {
              const isActive = activeSection === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between border-l-4 px-5 py-4 text-left text-sm transition-colors ${
                    isActive
                      ? 'border-[#1e3425] bg-[#f5f4ee] font-semibold text-[#1e3425]'
                      : 'border-transparent text-[#424843] hover:bg-[#f5f4ee] hover:text-[#1e3425]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      style={
                        isActive
                          ? { fontVariationSettings: "'FILL' 1" }
                          : undefined
                      }
                    >
                      {item.icon}
                    </span>

                    {item.label}
                  </span>

                  <span className="material-symbols-outlined text-[18px]">
                    chevron_right
                  </span>
                </button>
              )
            })}
          </nav>

          <Link
            to="/shop"
            className="flex items-center gap-2 px-1 text-sm font-medium text-[#54624f] transition-colors hover:text-[#1e3425]"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Back to Shop
          </Link>
        </aside>

        <section className="min-w-0 lg:col-span-8 xl:col-span-9">
          <div className="mb-6 border-b border-[#c3c8c1] pb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1b1c19] sm:text-3xl">
              {activeMenuItem?.label}
            </h1>

            <p className="mt-1 text-sm leading-6 text-[#424843]">
              {activeSection === 'details' &&
                'Manage your personal information and account password.'}

              {activeSection === 'orders' &&
                'View your past TerraWear purchases and order receipts.'}

              {activeSection === 'addresses' &&
                'Manage your Philippine delivery addresses for faster checkout.'}
            </p>
          </div>

          {loadError && (
            <p
              className="mb-5 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
              role="alert"
            >
              {loadError}
            </p>
          )}

          {activeSection === 'details' && (
            <div className="space-y-6">
              <section className="rounded-lg border border-[#c3c8c1] bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[21px] text-[#1e3425]">
                    person
                  </span>

                  <div>
                    <h2 className="text-lg font-semibold text-[#1b1c19]">
                      Personal Information
                    </h2>

                    <p className="mt-1 text-sm text-[#737972]">
                      Update your contact details and account information.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleProfileSubmit}>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className={labelClass} htmlFor="full-name">
                        Full Name
                      </label>

                      <input
                        id="full-name"
                        type="text"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        disabled={isLoadingAccount || isSavingProfile}
                        className={inputClass}
                        autoComplete="name"
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="email-address">
                        Email Address
                      </label>

                      <input
                        id="email-address"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        disabled={isLoadingAccount || isSavingProfile}
                        className={inputClass}
                        autoComplete="email"
                        required
                      />
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="mobile-number">
                        Mobile Number
                      </label>

                      <input
                        id="mobile-number"
                        type="tel"
                        value={account.phone || ''}
                        disabled
                        className={inputClass}
                      />

                      <p className="mt-1 text-xs text-[#737972]">
                        Manage this number in Saved Addresses.
                      </p>
                    </div>
                  </div>

                  {profileError && (
                    <p className="mt-4 text-sm text-[#ba1a1a]" role="alert">
                      {profileError}
                    </p>
                  )}

                  {profileMessage && (
                    <p className="mt-4 text-sm text-[#344b3a]" role="status">
                      {profileMessage}
                    </p>
                  )}

                  <div className="mt-6 flex justify-end border-t border-[#e4e2dd] pt-5">
                    <button
                      type="submit"
                      disabled={isSavingProfile || isLoadingAccount}
                      className="rounded-md border border-[#344b3a] bg-[#344b3a] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSavingProfile ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-lg border border-[#c3c8c1] bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[21px] text-[#1e3425]">
                    lock
                  </span>

                  <div>
                    <h2 className="text-lg font-semibold text-[#1b1c19]">
                      Password
                    </h2>

                    <p className="mt-1 text-sm text-[#737972]">
                      Update your account password.
                    </p>
                  </div>
                </div>

                <form onSubmit={handlePasswordSubmit}>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className={labelClass} htmlFor="current-password">
                        Current Password
                      </label>

                      <div className="relative">
                        <input
                          id="current-password"
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(event) =>
                            setCurrentPassword(event.target.value)
                          }
                          disabled={isUpdatingPassword}
                          className={`${inputClass} pr-12`}
                          placeholder="Enter current password"
                          autoComplete="current-password"
                          required
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword((value) => !value)
                          }
                          aria-label={
                            showCurrentPassword
                              ? 'Hide current password'
                              : 'Show current password'
                          }
                          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                        >
                          <span className="material-symbols-outlined">
                            {showCurrentPassword
                              ? 'visibility_off'
                              : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="new-password">
                        New Password
                      </label>

                      <div className="relative">
                        <input
                          id="new-password"
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(event) =>
                            setNewPassword(event.target.value)
                          }
                          disabled={isUpdatingPassword}
                          className={`${inputClass} pr-12`}
                          placeholder="Minimum 8 characters"
                          autoComplete="new-password"
                          required
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowNewPassword((value) => !value)
                          }
                          aria-label={
                            showNewPassword
                              ? 'Hide new password'
                              : 'Show new password'
                          }
                          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                        >
                          <span className="material-symbols-outlined">
                            {showNewPassword
                              ? 'visibility_off'
                              : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className={labelClass}
                        htmlFor="confirm-password"
                      >
                        Confirm New Password
                      </label>

                      <div className="relative">
                        <input
                          id="confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          disabled={isUpdatingPassword}
                          className={`${inputClass} pr-12`}
                          placeholder="Re-enter new password"
                          autoComplete="new-password"
                          required
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((value) => !value)
                          }
                          aria-label={
                            showConfirmPassword
                              ? 'Hide confirmation password'
                              : 'Show confirmation password'
                          }
                          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                        >
                          <span className="material-symbols-outlined">
                            {showConfirmPassword
                              ? 'visibility_off'
                              : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {passwordError && (
                    <p className="mt-4 text-sm text-[#ba1a1a]" role="alert">
                      {passwordError}
                    </p>
                  )}

                  {passwordMessage && (
                    <p className="mt-4 text-sm text-[#344b3a]" role="status">
                      {passwordMessage}
                    </p>
                  )}

                  <div className="mt-6 flex justify-end border-t border-[#e4e2dd] pt-5">
                    <button
                      type="submit"
                      disabled={isUpdatingPassword}
                      className="rounded-md border border-[#344b3a] bg-[#344b3a] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-lg border border-[#e7b6b2] bg-white p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#93000a]">
                      Delete Account
                    </h2>

                    <p className="mt-1 max-w-xl text-sm leading-6 text-[#737972]">
                      Permanently delete your TerraWear account. This action
                      cannot be undone.
                    </p>
                  </div>

                  {!showDeleteConfirmation && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeletePassword('')
                        setShowDeleteConfirmation(true)
                      }}
                      className="w-fit rounded-md border border-[#ba1a1a] px-4 py-2 text-sm font-medium text-[#ba1a1a] transition-colors hover:bg-[#fff7f6]"
                    >
                      Delete Account
                    </button>
                  )}
                </div>

                {showDeleteConfirmation && (
                  <form
                    onSubmit={handleDeleteAccount}
                    className="mt-5 border-t border-[#e7b6b2] pt-5"
                  >
                    <label
                      className={labelClass}
                      htmlFor="delete-account-password"
                    >
                      Enter your current password to confirm
                    </label>

                    <input
                      id="delete-account-password"
                      type="password"
                      value={deletePassword}
                      onChange={(event) =>
                        setDeletePassword(event.target.value)
                      }
                      className={inputClass}
                      autoComplete="current-password"
                      required
                    />

                    {deleteError && (
                      <p className="mt-3 text-sm text-[#ba1a1a]" role="alert">
                        {deleteError}
                      </p>
                    )}

                    <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteConfirmation(false)
                          setDeletePassword('')
                          setDeleteError('')
                        }}
                        disabled={isDeletingAccount}
                        className="rounded-md border border-[#c3c8c1] px-5 py-2.5 text-sm font-medium text-[#424843] hover:bg-[#f5f4ee]"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={isDeletingAccount}
                        className="rounded-md bg-[#ba1a1a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#93000a] disabled:opacity-60"
                      >
                        {isDeletingAccount
                          ? 'Deleting...'
                          : 'Confirm Deletion'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          )}

          {activeSection === 'addresses' && (
            <div>
              <div className="flex flex-col justify-between gap-4 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-[#424843]">
                    Manage your Philippine delivery addresses for faster
                    checkout.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openNewAddressForm}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-[#344b3a] bg-[#344b3a] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425]"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>
                  Add New Address
                </button>
              </div>

              {addressError && (
                <p
                  className="mt-5 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
                  role="alert"
                >
                  {addressError}
                </p>
              )}

              {addressMessage && (
                <p
                  className="mt-5 rounded-md border border-[#c3d5bc] bg-[#edf4e9] px-4 py-3 text-sm text-[#1e3425]"
                  role="status"
                >
                  {addressMessage}
                </p>
              )}

              {showAddressForm && (
                <section className="mt-6 rounded-lg border border-[#c3c8c1] bg-white p-6">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-[#1b1c19]">
                      {editingAddressId
                        ? 'Edit Delivery Address'
                        : 'Add New Delivery Address'}
                    </h2>

                    <button
                      type="button"
                      onClick={closeAddressForm}
                      className="text-sm font-medium text-[#54624f] hover:text-[#1e3425]"
                    >
                      Cancel
                    </button>
                  </div>

                  <form
                    onSubmit={handleAddressSubmit}
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                  >
                    <div>
                      <label className={labelClass} htmlFor="address-label">
                        Address Label
                      </label>

                      <input
                        id="address-label"
                        name="label"
                        value={addressForm.label}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="e.g. Home, Office"
                        required
                      />
                    </div>

                    <div>
                      <label
                        className={labelClass}
                        htmlFor="recipient-name"
                      >
                        Recipient Name
                      </label>

                      <input
                        id="recipient-name"
                        name="recipientName"
                        value={addressForm.recipientName}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="Full name of recipient"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        className={labelClass}
                        htmlFor="street-address"
                      >
                        Street Address / Unit / Building
                      </label>

                      <input
                        id="street-address"
                        name="streetAddress"
                        value={addressForm.streetAddress}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="House number, street, building"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClass} htmlFor="apartment">
                        Apartment / Unit / Barangay
                      </label>

                      <input
                        id="apartment"
                        name="apartment"
                        value={addressForm.apartment}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="Optional"
                      />
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="address-city">
                        City / Municipality
                      </label>

                      <input
                        id="address-city"
                        name="city"
                        value={addressForm.city}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="e.g. Makati City"
                        required
                      />
                    </div>

                    <div>
                      <label
                        className={labelClass}
                        htmlFor="address-state"
                      >
                        Province / Region
                      </label>

                      <input
                        id="address-state"
                        name="state"
                        value={addressForm.state}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="e.g. Metro Manila"
                        required
                      />
                    </div>

                    <div>
                      <label
                        className={labelClass}
                        htmlFor="address-postal-code"
                      >
                        Postal Code
                      </label>

                      <input
                        id="address-postal-code"
                        name="postalCode"
                        value={addressForm.postalCode}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="Postal code"
                        required
                      />
                    </div>

                    <div>
                      <label
                        className={labelClass}
                        htmlFor="address-phone"
                      >
                        Mobile Number
                      </label>

                      <input
                        id="address-phone"
                        name="phone"
                        type="tel"
                        value={addressForm.phone}
                        onChange={handleAddressFieldChange}
                        className={inputClass}
                        placeholder="09XX XXX XXXX"
                        required
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#424843] sm:col-span-2">
                      <input
                        type="checkbox"
                        name="isDefault"
                        checked={addressForm.isDefault}
                        onChange={handleAddressFieldChange}
                        className="h-4 w-4 rounded border-[#c3c8c1] accent-[#1e3425]"
                      />
                      Set as my default delivery address
                    </label>

                    {addressError && (
                      <p
                        className="text-sm text-[#ba1a1a] sm:col-span-2"
                        role="alert"
                      >
                        {addressError}
                      </p>
                    )}

                    <div className="flex justify-end pt-2 sm:col-span-2">
                      <button
                        type="submit"
                        disabled={isSavingAddress}
                        className="rounded-md border border-[#344b3a] bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:opacity-60"
                      >
                        {isSavingAddress
                          ? 'Saving Address...'
                          : editingAddressId
                            ? 'Save Changes'
                            : 'Save Address'}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {isLoadingAddresses ? (
                <div className="py-16 text-center text-sm text-[#737972]">
                  Loading saved addresses...
                </div>
              ) : addresses.length === 0 ? (
                <div className="mt-6 rounded-lg border border-dashed border-[#c3c8c1] bg-white px-6 py-14 text-center">
                  <span className="material-symbols-outlined text-4xl text-[#54624f]">
                    location_on
                  </span>

                  <h2 className="mt-3 text-lg font-semibold text-[#1e3425]">
                    No Saved Addresses Yet
                  </h2>

                  <p className="mt-1 text-sm text-[#737972]">
                    Add a delivery address to make your next checkout faster.
                  </p>

                  <button
                    type="button"
                    onClick={openNewAddressForm}
                    className="mt-5 rounded-md bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1e3425]"
                  >
                    Add Your First Address
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {addresses.map((address) => (
                    <article
                      key={address._id}
                      className="flex flex-col justify-between rounded-lg border border-[#c3c8c1] bg-white p-6 transition-colors hover:border-[#82917b]"
                    >
                      <div>
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h2 className="text-lg font-semibold text-[#1b1c19]">
                            {address.label}
                          </h2>

                          {address.isDefault && (
                            <span className="inline-flex items-center rounded border border-[#c3d5bc] bg-[#d5e4cb] px-2.5 py-1 text-xs font-medium text-[#1e3425]">
                              Default
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 text-sm leading-6 text-[#424843]">
                          <p className="font-medium text-[#1b1c19]">
                            {address.recipientName}
                          </p>

                          <p>{address.streetAddress}</p>

                          {address.apartment && <p>{address.apartment}</p>}

                          <p>
                            {address.city}, {address.state}{' '}
                            {address.postalCode}
                          </p>

                          <p>Philippines</p>

                          <p className="pt-2 text-sm text-[#737972]">
                            {address.phone}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[#e4e2dd] pt-5">
                        {!address.isDefault && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSetDefaultAddress(address._id)
                            }
                            className="text-sm font-medium text-[#344b3a] underline underline-offset-4 hover:text-[#1e3425]"
                          >
                            Set as Default
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditAddressForm(address)}
                          className="text-sm font-medium text-[#344b3a] underline underline-offset-4 hover:text-[#1e3425]"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveAddress(address._id)}
                          className="text-sm font-medium text-[#737972] transition-colors hover:text-[#ba1a1a]"
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'orders' && (
            <div className="space-y-4">
              {ordersError && (
                <p
                  className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
                  role="alert"
                >
                  {ordersError}
                </p>
              )}

              {isLoadingOrders ? (
                <div className="rounded-lg border border-[#c3c8c1] bg-white py-16 text-center text-sm text-[#737972]">
                  Loading your order history...
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#c3c8c1] bg-white px-6 py-14 text-center">
                  <span className="material-symbols-outlined text-4xl text-[#54624f]">
                    receipt_long
                  </span>

                  <h2 className="mt-3 text-lg font-semibold text-[#1e3425]">
                    No Orders Yet
                  </h2>

                  <p className="mt-1 text-sm text-[#737972]">
                    Your TerraWear purchases will appear here once you place
                    your first order.
                  </p>

                  <Link
                    to="/shop"
                    className="mt-5 inline-flex rounded-md bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425]"
                  >
                    Explore the Shop
                  </Link>
                </div>
              ) : (
                orders.map((order) => {
                  const orderId = order._id
                  const isExpanded = expandedOrderId === orderId

                  return (
                    <article
                      key={orderId}
                      className="rounded-lg border border-[#c3c8c1] bg-white p-6 transition-colors hover:border-[#82917b]"
                    >
                      <div className="flex flex-col justify-between gap-3 border-b border-[#e4e2dd] pb-4 sm:flex-row sm:items-center">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="text-base font-semibold text-[#1b1c19]">
                            Order #{order.orderNumber}
                          </span>

                          <span className="text-sm text-[#737972]">
                            {formatDate(order.createdAt)}
                          </span>
                        </div>

                        <span
                          className={`inline-flex w-fit items-center rounded border px-2.5 py-1 text-xs font-medium capitalize ${statusClass(order.status)}`}
                        >
                          {order.status || 'placed'}
                        </span>
                      </div>

                      <div className="space-y-3 py-4">
                        {(order.items || []).map((item, index) => (
                          <div
                            key={`${item.product || item.sku || item.name}-${index}`}
                            className="flex items-start justify-between gap-4"
                          >
                            <div className="flex items-start gap-3">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="h-14 w-14 rounded-md bg-[#efeee9] object-cover"
                                />
                              )}

                              <div>
                                <p className="text-sm font-medium text-[#1b1c19]">
                                  {item.name}
                                </p>

                                <p className="text-xs text-[#737972]">
                                  Quantity: {item.quantity}
                                </p>
                              </div>
                            </div>

                            <span className="shrink-0 text-sm font-medium text-[#1b1c19]">
                              {formatPeso(item.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-col justify-between gap-4 border-t border-[#e4e2dd] pt-4 sm:flex-row sm:items-center">
                        <div>
                          <span className="block text-xs text-[#737972]">
                            Total
                          </span>

                          <span className="text-lg font-semibold text-[#1b1c19]">
                            {formatPeso(order.total)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrderId(
                              isExpanded ? null : orderId
                            )
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-4 py-2.5 text-sm font-medium text-[#344b3a] transition-colors hover:border-[#82917b] hover:bg-[#f5f4ee]"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            receipt_long
                          </span>
                          {isExpanded ? 'Hide Receipt' : 'View Receipt'}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-5 rounded-md border border-[#e4e2dd] bg-[#fbf9f4] p-5">
                          <h3 className="text-base font-semibold text-[#1e3425]">
                            Order Receipt
                          </h3>

                          <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                            <div>
                              <p className="text-xs text-[#737972]">
                                Order Number
                              </p>
                              <p className="font-medium text-[#1b1c19]">
                                {order.orderNumber}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#737972]">
                                Order Date
                              </p>
                              <p className="font-medium text-[#1b1c19]">
                                {formatDate(order.createdAt)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#737972]">
                                Customer
                              </p>
                              <p className="font-medium text-[#1b1c19]">
                                {order.customer?.fullName || '—'}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#737972]">
                                Payment Method
                              </p>
                              <p className="font-medium text-[#1b1c19]">
                                {paymentLabel(order.paymentMethod)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#737972]">
                                Delivery Method
                              </p>
                              <p className="font-medium capitalize text-[#1b1c19]">
                                {order.deliveryMethod || '—'}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#737972]">
                                Order Status
                              </p>
                              <p className="font-medium capitalize text-[#1b1c19]">
                                {order.status || 'placed'}
                              </p>
                            </div>
                          </div>

                          <div className="mt-5 border-t border-[#e4e2dd] pt-4">
                            <h4 className="text-sm font-semibold text-[#1e3425]">
                              Delivery Address
                            </h4>

                            <p className="mt-2 text-sm leading-6 text-[#424843]">
                              {order.customer?.fullName}
                              <br />
                              {order.deliveryAddress?.streetAddress}
                              {order.deliveryAddress?.apartment &&
                                `, ${order.deliveryAddress.apartment}`}
                              <br />
                              {order.deliveryAddress?.city},{' '}
                              {order.deliveryAddress?.state}{' '}
                              {order.deliveryAddress?.postalCode}
                              <br />
                              {order.deliveryAddress?.country || 'Philippines'}
                            </p>
                          </div>

                          <div className="mt-5 space-y-2 border-t border-[#e4e2dd] pt-4 text-sm">
                            <div className="flex justify-between gap-4">
                              <span className="text-[#737972]">
                                Subtotal
                              </span>
                              <span>{formatPeso(order.subtotal)}</span>
                            </div>

                            <div className="flex justify-between gap-4">
                              <span className="text-[#737972]">
                                Shipping
                              </span>
                              <span>{formatPeso(order.shippingFee)}</span>
                            </div>

                            <div className="flex justify-between gap-4 border-t border-[#e4e2dd] pt-3 font-semibold text-[#1b1c19]">
                              <span>Total Amount</span>
                              <span>{formatPeso(order.total)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  )
                })
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default MyAccount
