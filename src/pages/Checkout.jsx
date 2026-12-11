
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { apiRequest, getStoredSession } from '../services/api'

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const paymentMethods = [
  {
    value: 'cash_on_delivery',
    label: 'Cash on Delivery',
    description: 'Pay when your order arrives',
    icon: 'payments',
  },
  {
    value: 'gcash',
    label: 'GCash',
    description: 'Pay using your GCash wallet',
    icon: 'smartphone',
  },
  {
    value: 'maya',
    label: 'Maya',
    description: 'Pay using your Maya wallet',
    icon: 'account_balance_wallet',
  },
  {
    value: 'bank_transfer',
    label: 'Bank Transfer',
    description: 'Transfer through your preferred bank',
    icon: 'account_balance',
  },
]

function FieldLabel({ htmlFor, children, required = false }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1 block text-sm font-medium text-[#1b1c19]"
    >
      {children}
      {required && <span className="ml-1 text-[#c2414b]">*</span>}
    </label>
  )
}

function Checkout() {
  const navigate = useNavigate()

  const {
    cartItems,
    cartCount,
    cartSubtotal,
    isCartLoading,
    clearCart,
    refreshCart,
  } = useCart()

  const [deliveryMethod, setDeliveryMethod] = useState('standard')
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [orderDetails, setOrderDetails] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isLoadingSavedDetails, setIsLoadingSavedDetails] = useState(false)
  const [savedDetailsError, setSavedDetailsError] = useState('')

  const [formValues, setFormValues] = useState(() => {
    const session = getStoredSession()
    const user = session.user || {}
    const address = user.shippingAddress || {}

    return {
      fullName: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      streetAddress: address.streetAddress || '',
      apartment: address.apartment || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
    }
  })

  const shippingCost = deliveryMethod === 'express' ? 250 : 0
  const totalAmount = cartSubtotal + shippingCost

  const selectedPayment = paymentMethods.find(
    (method) => method.value === paymentMethod
  )

  const hasSavedDeliveryDetails = Boolean(
    formValues.phone &&
    formValues.streetAddress &&
    formValues.city &&
    formValues.state &&
    formValues.postalCode
  )

  useEffect(() => {
    const session = getStoredSession()

    if (!session.token) return undefined

    let isMounted = true

    const loadSavedDetails = async () => {
      setIsLoadingSavedDetails(true)
      setSavedDetailsError('')

      try {
        const response = await apiRequest('/api/auth/me')

        if (!isMounted) return

        const user = response.data || {}
        const address = user.shippingAddress || {}

        setFormValues((current) => ({
          ...current,
          fullName: user.name || current.fullName,
          email: user.email || current.email,
          phone: user.phone || '',
          streetAddress: address.streetAddress || '',
          apartment: address.apartment || '',
          city: address.city || '',
          state: address.state || '',
          postalCode: address.postalCode || '',
        }))

        if (session.storage) {
          session.storage.setItem('user', JSON.stringify(user))
        }
      } catch (error) {
        if (isMounted) {
          setSavedDetailsError(
            error.message || 'Unable to load your saved account details.'
          )
        }
      } finally {
        if (isMounted) {
          setIsLoadingSavedDetails(false)
        }
      }
    }

    loadSavedDetails()

    return () => {
      isMounted = false
    }
  }, [])

  const handleFieldChange = (event) => {
    const { name, value } = event.target

    setFormValues((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    if (cartItems.length === 0) {
      setSubmitError('Your cart is empty.')
      return
    }

    const session = getStoredSession()

    if (!session.token) {
      navigate('/login', { replace: true, state: { from: '/checkout' } })
      return
    }

    const formData = new FormData(event.currentTarget)
    const fullName = String(formData.get('fullName') || '').trim()

    const payload = {
      customer: {
        fullName,
        email: String(formData.get('email') || '').trim(),
        phone: String(formData.get('phone') || '').trim(),
      },
      deliveryAddress: {
        streetAddress: String(formData.get('streetAddress') || '').trim(),
        apartment: String(formData.get('apartment') || '').trim(),
        city: String(formData.get('city') || '').trim(),
        state: String(formData.get('state') || '').trim(),
        postalCode: String(formData.get('postalCode') || '').trim(),
      },
      deliveryMethod,
      paymentMethod,
    }

    try {
      setIsSubmitting(true)

      const response = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      setCustomerName(fullName)
      setOrderDetails(response.data)
      setOrderPlaced(true)
      clearCart({ persist: false })
    } catch (error) {
      setSubmitError(error.message || 'Unable to place your order.')

      if (error.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('user')

        window.dispatchEvent(new Event('terrawear-user-updated'))
        navigate('/login', { replace: true, state: { from: '/checkout' } })
      } else if (error.status === 409) {
        const refreshResult = await refreshCart()

        if (!refreshResult.success) {
          setSubmitError(
            `${error.message} Please return to your cart and review the quantities.`
          )
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#f5f4ee]">
      <div className="w-full bg-[#f5f4ee] py-4">
        <nav
          aria-label="Checkout Progress"
          className="mx-auto flex max-w-[1200px] items-center gap-2 px-6 text-sm font-medium"
        >
          <Link
            to="/cart"
            className="flex items-center gap-1 text-[#424843] transition-colors hover:text-[#1e3425]"
          >
            <span className="material-symbols-outlined text-[18px]">
              shopping_cart
            </span>
            <span>Cart</span>
          </Link>

          <span className="text-[#c3c8c1]">/</span>

          <span className="font-semibold text-[#1e3425]">
            Information &amp; Delivery
          </span>
        </nav>
      </div>

      <div className="mx-auto w-full max-w-[1200px] px-6 py-6">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#1b1c19] sm:text-3xl">
            Checkout &amp; Delivery
          </h1>

          <p className="mt-1 text-sm text-[#424843]">
            Please provide your details below for plastic-free
            carbon-neutral dispatch.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <section className="rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#1e3425]">
                    badge
                  </span>

                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    1. Contact Information
                  </h2>
                </div>

                <p className="mb-4 text-xs leading-5 text-[#737972]">
                  {isLoadingSavedDetails
                    ? 'Loading your saved contact and delivery details...'
                    : hasSavedDeliveryDetails
                      ? 'Your saved account details have been filled in. You can still edit them for this order.'
                      : 'Your account does not have saved delivery details yet. Add them once in Account Settings to autofill future checkouts.'}{' '}
                  {!isLoadingSavedDetails && !hasSavedDeliveryDetails && (
                    <Link
                      to="/account"
                      className="font-semibold text-[#344b3a] underline underline-offset-2 hover:text-[#1e3425]"
                    >
                      Open Account Settings
                    </Link>
                  )}
                </p>

                {savedDetailsError && (
                  <p className="mb-4 text-xs text-[#ba1a1a]" role="status">
                    {savedDetailsError}
                  </p>
                )}

                <p className="mb-4 text-xs text-[#737972]">
                  Fields marked <span className="font-semibold text-[#c2414b]">*</span> are required.
                </p>

                <div className="space-y-4">
                  <div>
                    <FieldLabel htmlFor="full-name" required>
                      Full Name
                    </FieldLabel>

                    <input
                      id="full-name"
                      name="fullName"
                      type="text"
                      value={formValues.fullName}
                      onChange={handleFieldChange}
                      autoComplete="name"
                      placeholder="Maria Santos"
                      required
                      className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base text-[#1b1c19] outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="email" required>
                        Email Address
                      </FieldLabel>

                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={formValues.email}
                        onChange={handleFieldChange}
                        autoComplete="email"
                        placeholder="maria.santos@gmail.com"
                        required
                        className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base text-[#1b1c19] outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                      />

                      <span className="mt-1 block text-xs text-[#737972]">
                        For order confirmation and tracking receipt.
                      </span>
                    </div>

                    <div>
                      <FieldLabel htmlFor="phone" required>
                        Phone Number
                      </FieldLabel>

                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formValues.phone}
                        onChange={handleFieldChange}
                        autoComplete="tel"
                        placeholder="0917 555 1234"
                        required
                        className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base text-[#1b1c19] outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                      />

                      <span className="mt-1 block text-xs text-[#737972]">
                        For courier delivery notifications only.
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#1e3425]">
                    local_shipping
                  </span>

                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    2. Delivery Address
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <FieldLabel htmlFor="street-address" required>
                      Street Address
                    </FieldLabel>

                    <input
                      id="street-address"
                      name="streetAddress"
                      type="text"
                      value={formValues.streetAddress}
                      onChange={handleFieldChange}
                      autoComplete="address-line1"
                      placeholder="House number, street name, building"
                      required
                      className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base text-[#1b1c19] outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <FieldLabel htmlFor="apt-suite">
                        Apartment, Suite, Unit
                      </FieldLabel>

                      <span className="text-xs text-[#737972]">
                        Optional
                      </span>
                    </div>

                    <input
                      id="apt-suite"
                      name="apartment"
                      type="text"
                      value={formValues.apartment}
                      onChange={handleFieldChange}
                      autoComplete="address-line2"
                      placeholder="Apartment, floor, or unit number"
                      className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base text-[#1b1c19] outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <FieldLabel htmlFor="city" required>
                        City
                      </FieldLabel>

                      <input
                        id="city"
                        name="city"
                        type="text"
                        value={formValues.city}
                        onChange={handleFieldChange}
                        autoComplete="address-level2"
                        placeholder="Makati City"
                        required
                        className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="state" required>
                        Province
                      </FieldLabel>

                      <input
                        id="state"
                        name="state"
                        type="text"
                        value={formValues.state}
                        onChange={handleFieldChange}
                        autoComplete="address-level1"
                        placeholder="Metro Manila"
                        required
                        className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="postal-code" required>
                        Postal Code
                      </FieldLabel>

                      <input
                        id="postal-code"
                        name="postalCode"
                        type="text"
                        value={formValues.postalCode}
                        onChange={handleFieldChange}
                        autoComplete="postal-code"
                        placeholder="1223"
                        required
                        className="w-full rounded border border-[#c3c8c1] bg-white px-3.5 py-2.5 text-base outline-none transition-colors focus:bg-[#f5f4ee] focus:ring-2 focus:ring-[#1e3425]"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#1e3425]">
                    nest_eco_leaf
                  </span>

                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    3. Delivery Method
                    <span className="ml-1 text-[#c2414b]">*</span>
                  </h2>
                </div>

                <fieldset className="space-y-2">
                  <legend className="sr-only">
                    Choose a delivery option
                  </legend>

                  <label
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg p-4 transition-colors ${
                      deliveryMethod === 'standard'
                        ? 'bg-[#d5e4cb]/25'
                        : 'bg-[#f5f4ee] hover:bg-[#efeee9]'
                    }`}
                    style={{
                      boxShadow:
                        deliveryMethod === 'standard'
                          ? 'inset 0 0 0 1.5px #1e3425'
                          : 'inset 0 0 0 1px #c3c8c1',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value="standard"
                        checked={deliveryMethod === 'standard'}
                        onChange={() => setDeliveryMethod('standard')}
                        className="mt-1 h-4 w-4 accent-[#1e3425]"
                      />

                      <div>
                        <span className="block text-sm font-semibold text-[#1e3425]">
                          Standard Carbon-Neutral Delivery
                        </span>

                        <span className="mt-0.5 block text-sm text-[#424843]">
                          3-5 business days via regional zero-emission fleet
                        </span>
                      </div>
                    </div>

                    <span className="whitespace-nowrap text-sm font-semibold text-[#1e3425]">
                      Free
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg p-4 transition-colors ${
                      deliveryMethod === 'express'
                        ? 'bg-[#d5e4cb]/25'
                        : 'bg-[#f5f4ee] hover:bg-[#efeee9]'
                    }`}
                    style={{
                      boxShadow:
                        deliveryMethod === 'express'
                          ? 'inset 0 0 0 1.5px #1e3425'
                          : 'inset 0 0 0 1px #c3c8c1',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value="express"
                        checked={deliveryMethod === 'express'}
                        onChange={() => setDeliveryMethod('express')}
                        className="mt-1 h-4 w-4 accent-[#1e3425]"
                      />

                      <div>
                        <span className="block text-sm font-semibold text-[#1b1c19]">
                          Express Eco Courier
                        </span>

                        <span className="mt-0.5 block text-sm text-[#424843]">
                          1-2 business days with 100% verified offsets
                        </span>
                      </div>
                    </div>

                    <span className="whitespace-nowrap text-sm font-semibold text-[#1b1c19]">
                      ₱250.00
                    </span>
                  </label>
                </fieldset>
              </section>

              <section className="rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-[#1e3425]">
                    credit_card
                  </span>

                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    4. Payment Method
                    <span className="ml-1 text-[#c2414b]">*</span>
                  </h2>
                </div>

                <fieldset>
                  <legend className="sr-only">
                    Choose a payment method
                  </legend>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {paymentMethods.map((method) => {
                      const isSelected = paymentMethod === method.value

                      return (
                        <label
                          key={method.value}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg p-4 transition-colors ${
                            isSelected
                              ? 'bg-[#d5e4cb]/25'
                              : 'bg-[#f5f4ee] hover:bg-[#efeee9]'
                          }`}
                          style={{
                            boxShadow: isSelected
                              ? 'inset 0 0 0 1.5px #1e3425'
                              : 'inset 0 0 0 1px #c3c8c1',
                          }}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method.value}
                            checked={isSelected}
                            onChange={() => setPaymentMethod(method.value)}
                            className="mt-1 h-4 w-4 accent-[#1e3425]"
                          />

                          <span className="material-symbols-outlined text-[24px] text-[#344b3a]">
                            {method.icon}
                          </span>

                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-[#1e3425]">
                              {method.label}
                            </span>

                            <span className="mt-0.5 block text-xs leading-5 text-[#737972]">
                              {method.description}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              </section>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={
                    isCartLoading ||
                    cartItems.length === 0 ||
                    isSubmitting ||
                    orderPlaced
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#344b3a] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    lock
                  </span>

                  <span>
                    {isCartLoading
                      ? 'Loading Cart...'
                      : isSubmitting
                        ? 'Processing Order...'
                        : `Place Order (${formatPeso(totalAmount)})`}
                  </span>
                </button>
              </div>
            </form>

            {submitError && (
              <p
                className="rounded-lg border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
                role="alert"
              >
                {submitError}
              </p>
            )}

            {orderPlaced && (
              <section className="rounded-lg bg-[#d5e4cb] p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#1e3425] text-white">
                    <span className="material-symbols-outlined text-[24px]">
                      done_all
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-[#121f0f]">
                      Order Placed Successfully!
                    </h3>

                    <p className="mt-1 text-base text-[#586753]">
                      Thank you, {customerName}. Your order #
                      {orderDetails?.orderNumber} has been saved successfully.
                      Product stock has been updated. Your order total is{' '}
                      {formatPeso(orderDetails?.total)}.
                    </p>

                    <div className="mt-3 space-y-1 text-sm text-[#1e3425]">
                      <p>
                        <span className="font-semibold">Payment Method:</span>{' '}
                        {paymentMethods.find(
                          (method) =>
                            method.value === orderDetails?.paymentMethod
                        )?.label || selectedPayment?.label}
                      </p>

                      <p>
                        <span className="font-semibold">Payment Status:</span>{' '}
                        {orderDetails?.paymentStatus || 'pending'}
                      </p>

                      <p>
                        <span className="font-semibold">Order Status:</span>{' '}
                        {orderDetails?.status || 'placed'}
                      </p>
                    </div>

                    <Link
                      to="/shop"
                      className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#1e3425] hover:underline"
                    >
                      Continue Shopping
                      <span className="material-symbols-outlined text-[16px]">
                        arrow_forward
                      </span>
                    </Link>
                  </div>
                </div>
              </section>
            )}
          </div>

          {!orderPlaced && (
            <aside className="lg:sticky lg:top-20 lg:col-span-5">
              <div className="rounded-lg bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between pb-2">
                  <h2 className="text-lg font-semibold text-[#1e3425]">
                    Order Summary
                  </h2>

                  <span className="rounded-full bg-[#d5e4cb] px-2.5 py-0.5 text-xs font-medium text-[#586753]">
                    {cartCount} {cartCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="space-y-4 py-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded bg-[#efeee9]">
                        <img
                          src={item.image}
                          alt={item.alt || item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[#1b1c19]">
                          {item.name}
                        </h3>

                        <p className="text-sm text-[#424843]">
                          Qty: {item.quantity}
                          {item.variantDescription
                            ? ` • ${item.variantDescription}`
                            : ''}
                        </p>

                        <p className="text-xs text-[#737972]">
                          {item.material}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="whitespace-nowrap text-sm font-semibold text-[#1b1c19]">
                          {formatPeso(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {cartItems.length === 0 && (
                    <p className="py-4 text-sm text-[#737972]">
                      Your cart is empty.
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t border-[#e4e2dd] pt-4">
                  <div className="flex items-center justify-between text-sm text-[#424843]">
                    <span>Subtotal</span>

                    <span className="font-medium text-[#1b1c19]">
                      {formatPeso(cartSubtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm text-[#424843]">
                    <span className="flex items-center gap-1">
                      Shipping
                      <span className="material-symbols-outlined text-[16px] text-[#54624f]">
                        info
                      </span>
                    </span>

                    <span className="font-medium text-[#1e3425]">
                      {shippingCost === 0
                        ? 'Free'
                        : formatPeso(shippingCost)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm text-[#424843]">
                    <span>Estimated Carbon Offsets</span>

                    <span className="font-medium text-[#1b1c19]">
                      ₱0.00 (Included)
                    </span>
                  </div>

                  <div className="my-2 h-px bg-[#e4e2dd]" />

                  <div className="flex items-center justify-between text-sm text-[#424843]">
                    <span>Payment Method</span>

                    <span className="font-medium text-[#1e3425]">
                      {selectedPayment?.label}
                    </span>
                  </div>

                  <div className="my-2 h-px bg-[#e4e2dd]" />

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-lg font-bold text-[#1b1c19]">
                        Total Amount
                      </span>

                      <span className="block text-xs text-[#737972]">
                        Taxes included
                      </span>
                    </div>

                    <span className="text-lg font-bold text-[#1b1c19]">
                      {formatPeso(totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 rounded-lg bg-[#efeee9] p-4">
                  <span className="select-none text-xl">🌿</span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1e3425]">
                      100% Plastic-Free Packaging Guarantee
                    </p>

                    <p className="mt-0.5 text-xs leading-tight text-[#424843]">
                      Enclosed in plant-based compostable film and
                      unbleached FSC-certified kraft paper tape.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}

export default Checkout
