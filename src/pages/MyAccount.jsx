
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const inputClass = 'w-full rounded-md border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a] disabled:cursor-not-allowed disabled:bg-[#f5f4ee] disabled:text-[#424843]'

const labelClass = 'mb-2 block text-sm font-medium text-[#424843]'

function readAccountSession() {
  try {
    if (localStorage.getItem('token')) {
      return {
        storage: 'local',
        token: localStorage.getItem('token'),
        user: JSON.parse(localStorage.getItem('user') || 'null'),
      }
    }

    if (sessionStorage.getItem('token')) {
      return {
        storage: 'session',
        token: sessionStorage.getItem('token'),
        user: JSON.parse(sessionStorage.getItem('user') || 'null'),
      }
    }
  } catch {
    return { storage: null, token: null, user: null }
  }

  return { storage: null, token: null, user: null }
}

function MyAccount() {
  const navigate = useNavigate()

  const [account, setAccount] = useState(readAccountSession)

  const [isLoadingAccount, setIsLoadingAccount] = useState(true)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  const [isEditing, setIsEditing] = useState(false)
  const [fullName, setFullName] = useState(account.user?.name || '')
  const [email, setEmail] = useState(account.user?.email || '')
  const [phone, setPhone] = useState(account.user?.phone || '')
  const [shippingAddress, setShippingAddress] = useState({
    streetAddress: account.user?.shippingAddress?.streetAddress || '',
    apartment: account.user?.shippingAddress?.apartment || '',
    city: account.user?.shippingAddress?.city || '',
    state: account.user?.shippingAddress?.state || '',
    postalCode: account.user?.shippingAddress?.postalCode || '',
  })

  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')

  const [isSavingDelivery, setIsSavingDelivery] = useState(false)
  const [deliveryMessage, setDeliveryMessage] = useState('')
  const [deliveryError, setDeliveryError] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const clearAccountSession = () => {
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
      if (!account.token) {
        navigate('/login', { replace: true })
        setIsLoadingAccount(false)
        return
      }

      try {
        const response = await fetch(
          'http://localhost:5000/api/auth/me',
          {
            headers: {
              Authorization: `Bearer ${account.token}`,
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          if (response.status === 401 || response.status === 404) {
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            sessionStorage.removeItem('token')
            sessionStorage.removeItem('user')
            navigate('/login', { replace: true })
            return
          }

          throw new Error(
            data.message || 'Unable to load account information.'
          )
        }

        if (!isMounted) return

        const updatedUser = data.data

        const storage =
          account.storage === 'local' ? localStorage : sessionStorage

        storage.setItem('user', JSON.stringify(updatedUser))

        setAccount((current) => ({
          ...current,
          user: updatedUser,
        }))

        setFullName(updatedUser.name)
        setEmail(updatedUser.email)
        setPhone(updatedUser.phone || '')
        setShippingAddress({
          streetAddress: updatedUser.shippingAddress?.streetAddress || '',
          apartment: updatedUser.shippingAddress?.apartment || '',
          city: updatedUser.shippingAddress?.city || '',
          state: updatedUser.shippingAddress?.state || '',
          postalCode: updatedUser.shippingAddress?.postalCode || '',
        })
      } catch (error) {
        if (isMounted) {
          setProfileError(
            error.message || 'Unable to connect to the server.'
          )
        }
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
  }, [account.token, account.storage, navigate])

  const cancelEditing = () => {
    setFullName(account.user?.name || '')
    setEmail(account.user?.email || '')
    setIsEditing(false)
    setProfileMessage('')
    setProfileError('')
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()

    setProfileMessage('')
    setProfileError('')

    if (!fullName.trim() || !email.trim()) {
      setProfileError('Please complete both fields.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(email.trim())) {
      setProfileError('Please provide a valid email address.')
      return
    }

    try {
      setIsSavingProfile(true)

      const response = await fetch(
        'http://localhost:5000/api/auth/me',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${account.token}`,
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
          }),
        }
      )

      const data = await response.json()

      if (response.status === 401) {
        clearAccountSession()
        return
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update account.')
      }

      const updatedUser = data.data

      const storage =
        account.storage === 'local' ? localStorage : sessionStorage

      storage.setItem('user', JSON.stringify(updatedUser))

      window.dispatchEvent(new Event('terrawear-user-updated'))

      setAccount((current) => ({
        ...current,
        user: updatedUser,
      }))

      setFullName(updatedUser.name)
      setEmail(updatedUser.email)
      setIsEditing(false)

      setProfileMessage(
        data.message || 'Account updated successfully!'
      )
    } catch (error) {
      setProfileError(
        error.message || 'Unable to connect to the server.'
      )
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleShippingAddressChange = (event) => {
    const { name, value } = event.target
    setShippingAddress((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleDeliveryDetailsSubmit = async (event) => {
    event.preventDefault()
    setDeliveryMessage('')
    setDeliveryError('')

    if (
      !phone.trim() ||
      !shippingAddress.streetAddress.trim() ||
      !shippingAddress.city.trim() ||
      !shippingAddress.state.trim() ||
      !shippingAddress.postalCode.trim()
    ) {
      setDeliveryError('Please complete your contact number and required delivery address fields.')
      return
    }

    try {
      setIsSavingDelivery(true)

      const response = await fetch(
        'http://localhost:5000/api/auth/me/delivery-details',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${account.token}`,
          },
          body: JSON.stringify({
            phone: phone.trim(),
            shippingAddress: {
              streetAddress: shippingAddress.streetAddress.trim(),
              apartment: shippingAddress.apartment.trim(),
              city: shippingAddress.city.trim(),
              state: shippingAddress.state.trim(),
              postalCode: shippingAddress.postalCode.trim(),
            },
          }),
        }
      )

      const data = await response.json()

      if (response.status === 401) {
        clearAccountSession()
        return
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save contact and delivery details.')
      }

      const updatedUser = data.data
      const storage = account.storage === 'local' ? localStorage : sessionStorage

      storage.setItem('user', JSON.stringify(updatedUser))
      window.dispatchEvent(new Event('terrawear-user-updated'))

      setAccount((current) => ({
        ...current,
        user: updatedUser,
      }))
      setPhone(updatedUser.phone || '')
      setShippingAddress({
        streetAddress: updatedUser.shippingAddress?.streetAddress || '',
        apartment: updatedUser.shippingAddress?.apartment || '',
        city: updatedUser.shippingAddress?.city || '',
        state: updatedUser.shippingAddress?.state || '',
        postalCode: updatedUser.shippingAddress?.postalCode || '',
      })
      setDeliveryMessage(data.message || 'Contact and delivery details saved successfully!')
    } catch (error) {
      setDeliveryError(error.message || 'Unable to connect to the server.')
    } finally {
      setIsSavingDelivery(false)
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
      setPasswordError(
        'Your new password must be at least 8 characters long.'
      )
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

      const response = await fetch(
        'http://localhost:5000/api/auth/me/password',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${account.token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        }
      )

      const data = await response.json()

      if (
        response.status === 401 &&
        data.message === 'Invalid or expired authentication token.'
      ) {
        clearAccountSession()
        return
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to update password.'
        )
      }

      setPasswordMessage(
        data.message || 'Password updated successfully!'
      )

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      setShowCurrentPassword(false)
      setShowNewPassword(false)
      setShowConfirmPassword(false)
    } catch (error) {
      setPasswordError(
        error.message || 'Unable to connect to the server.'
      )
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  const handleDeleteConfirmation = async (event) => {
    event.preventDefault()
    setDeleteError('')

    if (!deletePassword) {
      setDeleteError('Please enter your current password.')
      return
    }

    try {
      setIsDeletingAccount(true)

      const response = await fetch(
        'http://localhost:5000/api/auth/me',
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${account.token}`,
          },
          body: JSON.stringify({
            currentPassword: deletePassword,
          }),
        }
      )

      const data = await response.json()

      if (
        response.status === 401 &&
        data.message === 'Invalid or expired authentication token.'
      ) {
        clearAccountSession()
        return
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to delete your account.'
        )
      }

      localStorage.removeItem('token')
      localStorage.removeItem('user')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')

      window.dispatchEvent(new Event('terrawear-user-updated'))

      navigate('/login', {
        replace: true,
        state: { message: data.message },
      })
    } catch (error) {
      setDeleteError(
        error.message || 'Unable to connect to the server.'
      )
    } finally {
      setIsDeletingAccount(false)
    }
  }

  const nameForDisplay = account.user?.name || 'TerraWear Customer'
  const emailForDisplay = account.user?.email || ''

  return (
    <section className="min-h-screen bg-[#f5f4ee] px-4 py-10 text-[#1b1c19] sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1040px]">

        <div className="mb-8 flex flex-col gap-4 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#54624f]">
              Your TerraWear account
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
              Account Settings
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
              Manage your personal information and keep your account secure.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[#344b3a] transition-colors hover:text-[#1e3425] hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Back to Shop
          </Link>
        </div>

        <div className="mb-6 flex items-center gap-4 rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] px-5 py-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#c3c8c1] bg-[#efeee9] text-[#344b3a]">
            <span className="material-symbols-outlined text-[25px]">
              person
            </span>
          </div>

          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[#1e3425]">
              {isLoadingAccount ? 'Loading account...' : nameForDisplay}
            </p>

            <p className="truncate text-sm text-[#424843]">
              {emailForDisplay}
            </p>
          </div>
        </div>

        <div className="space-y-6">

          <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-7">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[21px] text-[#344b3a]">
                    person
                  </span>

                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    Personal Information
                  </h2>
                </div>

                <p className="mt-1 text-sm text-[#737972]">
                  View and update the details associated with your account.
                </p>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  disabled={isLoadingAccount}
                  onClick={() => {
                    setProfileMessage('')
                    setProfileError('')
                    setIsEditing(true)
                  }}
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-4 py-2 text-sm font-medium text-[#344b3a] transition-colors hover:border-[#82917b] hover:bg-[#f5f4ee] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    edit
                  </span>
                  Edit Profile
                </button>
              )}
            </div>

            <form onSubmit={handleProfileSubmit}>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass} htmlFor="account-full-name">
                    Full Name
                  </label>

                  <input
                    id="account-full-name"
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    disabled={!isEditing || isLoadingAccount || isSavingProfile}
                    className={inputClass}
                    placeholder="Enter your full name"
                    autoComplete="name"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="account-email">
                    Email Address
                  </label>

                  <input
                    id="account-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={!isEditing || isLoadingAccount || isSavingProfile}
                    className={inputClass}
                    placeholder="Enter your email address"
                    autoComplete="email"
                  />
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

              {isEditing && (
                <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#e4e2dd] pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={isSavingProfile}
                    className="rounded-md border border-[#c3c8c1] bg-white px-5 py-2.5 text-sm font-medium text-[#424843] transition-colors hover:bg-[#f5f4ee] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingProfile || isLoadingAccount}
                    className="rounded-md border border-[#344b3a] bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          </section>

          <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-7">
            <div className="mb-6">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[21px] text-[#344b3a]">
                  local_shipping
                </span>

                <h2 className="text-lg font-semibold text-[#1e3425]">
                  Contact &amp; Delivery Details
                </h2>
              </div>

              <p className="mt-1 text-sm text-[#737972]">
                Save your default contact number and delivery address. These details will automatically appear during checkout, and you can still change them for an individual order.
              </p>
            </div>

            <form onSubmit={handleDeliveryDetailsSubmit}>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="account-phone">
                    Contact Number
                  </label>
                  <input
                    id="account-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="09XX XXX XXXX"
                    autoComplete="tel"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="account-street-address">
                    Street Address
                  </label>
                  <input
                    id="account-street-address"
                    name="streetAddress"
                    type="text"
                    value={shippingAddress.streetAddress}
                    onChange={handleShippingAddressChange}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="House number, street, building, or subdivision"
                    autoComplete="address-line1"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="account-apartment">
                    Apartment, Unit, Barangay (Optional)
                  </label>
                  <input
                    id="account-apartment"
                    name="apartment"
                    type="text"
                    value={shippingAddress.apartment}
                    onChange={handleShippingAddressChange}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="Unit, floor, barangay, or additional directions"
                    autoComplete="address-line2"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="account-city">
                    City / Municipality
                  </label>
                  <input
                    id="account-city"
                    name="city"
                    type="text"
                    value={shippingAddress.city}
                    onChange={handleShippingAddressChange}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="City or municipality"
                    autoComplete="address-level2"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="account-state">
                    Province / Region
                  </label>
                  <input
                    id="account-state"
                    name="state"
                    type="text"
                    value={shippingAddress.state}
                    onChange={handleShippingAddressChange}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="Province or region"
                    autoComplete="address-level1"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="account-postal-code">
                    Postal Code
                  </label>
                  <input
                    id="account-postal-code"
                    name="postalCode"
                    type="text"
                    value={shippingAddress.postalCode}
                    onChange={handleShippingAddressChange}
                    disabled={isLoadingAccount || isSavingDelivery}
                    className={inputClass}
                    placeholder="Postal code"
                    autoComplete="postal-code"
                    required
                  />
                </div>
              </div>

              {deliveryError && (
                <p className="mt-4 text-sm text-[#ba1a1a]" role="alert">
                  {deliveryError}
                </p>
              )}

              {deliveryMessage && (
                <p className="mt-4 text-sm text-[#344b3a]" role="status">
                  {deliveryMessage}
                </p>
              )}

              <div className="mt-6 flex justify-end border-t border-[#e4e2dd] pt-5">
                <button
                  type="submit"
                  disabled={isSavingDelivery || isLoadingAccount}
                  className="w-full rounded-md border border-[#344b3a] bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isSavingDelivery ? 'Saving Details...' : 'Save Delivery Details'}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-7">
            <div className="mb-6">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[21px] text-[#344b3a]">
                  lock
                </span>

                <h2 className="text-lg font-semibold text-[#1e3425]">
                  Change Password
                </h2>
              </div>

              <p className="mt-1 text-sm text-[#737972]">
                Choose a strong password to help protect your account.
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

                <div>
                  <label className={labelClass} htmlFor="current-password">
                    Current Password
                  </label>

                  <div className="relative">
                    <input
                      id="current-password"
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      disabled={isUpdatingPassword}
                      className={`${inputClass} pr-11`}
                      placeholder="Current password"
                      autoComplete="current-password"
                    />

                    <button
                      type="button"
                      aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                      onClick={() => setShowCurrentPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {showCurrentPassword ? 'visibility_off' : 'visibility'}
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
                      onChange={(event) => setNewPassword(event.target.value)}
                      disabled={isUpdatingPassword}
                      className={`${inputClass} pr-11`}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowNewPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {showNewPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="confirm-new-password">
                    Confirm New Password
                  </label>

                  <div className="relative">
                    <input
                      id="confirm-new-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      disabled={isUpdatingPassword}
                      className={`${inputClass} pr-11`}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#737972] hover:text-[#1e3425]"
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {showConfirmPassword ? 'visibility_off' : 'visibility'}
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
                  className="w-full rounded-md border border-[#344b3a] bg-[#344b3a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[21px] text-[#ba1a1a]">
                    delete
                  </span>

                  <h2 className="text-lg font-semibold text-[#93000a]">
                    Delete Account
                  </h2>
                </div>

                <p className="mt-2 text-sm leading-6 text-[#424843]">
                  Permanently deleting your account will remove your TerraWear profile. This action cannot be undone.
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
                  className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-md border border-[#ba1a1a] bg-white px-4 py-2.5 text-sm font-medium text-[#ba1a1a] transition-colors hover:bg-[#ffdad6]/40"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    delete
                  </span>
                  Delete Account
                </button>
              )}
            </div>

            {showDeleteConfirmation && (
              <form
                onSubmit={handleDeleteConfirmation}
                className="mt-5 rounded-md border border-[#e7b6b2] bg-[#fff7f6] p-4"
              >
                <p className="text-sm font-semibold text-[#93000a]">
                  Are you sure you want to delete your account?
                </p>

                <p className="mt-1 text-sm text-[#424843]">
                  This will permanently delete your TerraWear account. You will no longer be able to access it.
                </p>

                <div className="mt-4">
                  <label
                    htmlFor="delete-account-password"
                    className={labelClass}
                  >
                    Enter your current password to confirm
                  </label>

                  <input
                    id="delete-account-password"
                    type="password"
                    value={deletePassword}
                    onChange={(event) => setDeletePassword(event.target.value)}
                    disabled={isDeletingAccount}
                    className={inputClass}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                  />
                </div>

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
                    className="rounded-md border border-[#c3c8c1] bg-white px-4 py-2 text-sm font-medium text-[#424843] hover:bg-[#f5f4ee] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isDeletingAccount || !deletePassword}
                    className="rounded-md border border-[#ba1a1a] bg-[#ba1a1a] px-4 py-2 text-sm font-medium text-white hover:bg-[#93000a] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isDeletingAccount ? 'Deleting Account...' : 'Confirm Deletion'}
                  </button>
                </div>
              </form>
            )}
          </section>

        </div>
      </div>
    </section>
  )
}

export default MyAccount
