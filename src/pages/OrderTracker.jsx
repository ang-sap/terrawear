
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'

const trackingSteps = [
  {
    key: 'placed',
    label: 'Order Placed',
    icon: 'receipt_long',
  },
  {
    key: 'processing',
    label: 'Processing',
    icon: 'inventory_2',
  },
  {
    key: 'shipped',
    label: 'Shipped',
    icon: 'local_shipping',
  },
  {
    key: 'completed',
    label: 'Delivered',
    icon: 'check_circle',
  },
]

const statusStyles = {
  placed: 'bg-[#fff6df] text-[#805900]',
  processing: 'bg-[#efeee9] text-[#424843]',
  shipped: 'bg-[#e7edf3] text-[#3d566e]',
  completed: 'bg-[#e9eee7] text-[#344b3a]',
  cancelled: 'bg-[#fff0ee] text-[#a52b2b]',
}

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (date) => {
  if (!date) return '—'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '—'

  return parsedDate.toLocaleString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const getStatusLabel = (status) => {
  const labels = {
    placed: 'Order Placed',
    processing: 'Processing',
    shipped: 'Shipped',
    completed: 'Delivered',
    cancelled: 'Cancelled',
  }

  return labels[status] || 'Order Status'
}

function OrderTracker() {
  const [orders, setOrders] = useState([])
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadOrders = async () => {
      try {
        const response = await apiRequest('/api/orders/mine')

        if (!isMounted) return

        const customerOrders = response.data || []

        setOrders(customerOrders)

        setSelectedOrderId((current) => {
          const currentStillExists = customerOrders.some(
            (order) => order._id === current
          )

          return currentStillExists
            ? current
            : customerOrders[0]?._id || ''
        })
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError.message || 'Unable to retrieve your orders.'
          )
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadOrders()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return orders

    return orders.filter((order) =>
      (order.orderNumber || '').toLowerCase().includes(query)
    )
  }, [orders, search])

  const selectedOrder = orders.find(
    (order) => order._id === selectedOrderId
  )

  const getProgressIndex = (status) =>
    trackingSteps.findIndex((step) => step.key === status)

  const getAddress = (address) => {
    if (!address) return 'No delivery address recorded.'

    return [
      address.streetAddress,
      address.apartment,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ]
      .filter(Boolean)
      .join(', ')
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#f5f4ee] text-sm text-[#737972]">
        Loading your orders...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f4ee] px-4 py-8 text-[#1b1c19] sm:px-6 md:py-12 lg:px-8">
      <div className="mx-auto max-w-[1150px] space-y-7">
        <section className="flex flex-col gap-4 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
              Your TerraWear purchases
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
              Order Tracker
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
              Follow your orders and check their latest fulfillment status.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[#344b3a] transition-colors hover:text-[#1e3425] hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Continue Shopping
          </Link>
        </section>

        {error && (
          <div
            className="flex items-start gap-2 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
            role="alert"
          >
            <span className="material-symbols-outlined text-[19px]">
              error
            </span>
            <p>{error}</p>
          </div>
        )}

        {!error && orders.length === 0 ? (
          <section className="rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] px-5 py-16 text-center">
            <span className="material-symbols-outlined text-5xl text-[#54624f]">
              shopping_bag
            </span>

            <h2 className="mt-4 text-xl font-semibold text-[#1e3425]">
              No orders yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#737972]">
              Once you place an order, you can follow its progress here.
            </p>

            <Link
              to="/shop"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-md bg-[#344b3a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
            >
              Explore Products
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </Link>
          </section>
        ) : !error ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <aside className="space-y-4 lg:col-span-4">
              <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
                <div className="border-b border-[#c3c8c1] px-5 py-4">
                  <h2 className="font-semibold text-[#1e3425]">
                    Your Orders
                  </h2>

                  <p className="mt-1 text-xs text-[#737972]">
                    {orders.length} {orders.length === 1 ? 'order' : 'orders'} found
                  </p>
                </div>

                <div className="border-b border-[#e4e2dd] bg-white p-4">
                  <div className="relative">
                    <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-[#737972]">
                      search
                    </span>

                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search order number"
                      aria-label="Search order number"
                      className="w-full rounded-md border border-[#c3c8c1] bg-[#fbf9f4] py-2.5 pl-10 pr-3 text-sm text-[#1b1c19] outline-none placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]"
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#e4e2dd]">
                  {filteredOrders.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-[#737972]">
                      No matching orders found.
                    </p>
                  ) : (
                    filteredOrders.map((order) => {
                      const isSelected = selectedOrderId === order._id

                      return (
                        <button
                          key={order._id}
                          type="button"
                          onClick={() => setSelectedOrderId(order._id)}
                          aria-pressed={isSelected}
                          className={`w-full border-l-2 px-5 py-4 text-left transition-colors ${
                            isSelected
                              ? 'border-l-[#1e3425] bg-[#e9eee7]'
                              : 'border-l-transparent hover:bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#1e3425]">
                                {order.orderNumber}
                              </p>

                              <p className="mt-1 text-xs text-[#737972]">
                                {formatDate(order.createdAt)}
                              </p>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold capitalize ${
                                statusStyles[order.status] ||
                                'bg-[#efeee9] text-[#424843]'
                              }`}
                            >
                              {getStatusLabel(order.status)}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-xs text-[#737972]">
                              {order.items?.length || 0} {order.items?.length === 1 ? 'item' : 'items'}
                            </span>

                            <span className="text-sm font-semibold text-[#1e3425]">
                              {formatPeso(order.total)}
                            </span>
                          </div>
                        </button>
                      )
                    })
                  )}
                </div>
              </section>
            </aside>

            <section className="min-w-0 space-y-5 lg:col-span-8">
              {selectedOrder && (
                <>
                  <article className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
                    <div className="flex flex-col gap-4 border-b border-[#c3c8c1] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#54624f]">
                          Order Details
                        </p>

                        <h2 className="mt-1 text-xl font-semibold text-[#1e3425]">
                          {selectedOrder.orderNumber}
                        </h2>

                        <p className="mt-1 text-xs text-[#737972]">
                          Placed on {formatDate(selectedOrder.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                          statusStyles[selectedOrder.status] ||
                          'bg-[#efeee9] text-[#424843]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {getStatusLabel(selectedOrder.status)}
                      </span>
                    </div>

                    {selectedOrder.status === 'cancelled' ? (
                      <div className="p-6 sm:p-8">
                        <div className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] p-5">
                          <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined text-2xl text-[#ba1a1a]">
                              cancel
                            </span>

                            <h3 className="font-semibold text-[#93000a]">
                              This order has been cancelled
                            </h3>
                          </div>

                          <p className="mt-2 text-sm leading-6 text-[#424843]">
                            This order will not proceed to delivery. Please
                            contact the store if you need assistance.
                          </p>

                          <p className="mt-3 text-xs text-[#737972]">
                            Last updated: {formatDate(selectedOrder.updatedAt)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-5 sm:p-8">
                        <div className="mb-8">
                          <div className="mb-6 flex flex-col gap-1">
                            <h3 className="text-base font-semibold text-[#1e3425]">
                              Order Progress
                            </h3>

                            <p className="text-sm text-[#737972]">
                              Follow the latest fulfillment status of your purchase.
                            </p>
                          </div>

                          <ol className="relative grid grid-cols-1 gap-5 md:grid-cols-4 md:gap-3">
                            {trackingSteps.map((step, index) => {
                              const progressIndex = getProgressIndex(
                                selectedOrder.status
                              )

                              const isCompleted = index < progressIndex
                              const isCurrent = index === progressIndex
                              const isReached = index <= progressIndex

                              return (
                                <li
                                  key={step.key}
                                  className="relative flex items-center gap-3 md:flex-col md:items-center md:gap-3 md:text-center"
                                >
                                  {index < trackingSteps.length - 1 && (
                                    <div
                                      className={`absolute left-[15px] top-8 h-[calc(100%+12px)] w-0.5 md:left-1/2 md:top-4 md:h-0.5 md:w-full ${
                                        isReached
                                          ? 'bg-[#54624f]'
                                          : 'bg-[#c3c8c1]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  )}

                                  <div
                                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                                      isCompleted
                                        ? 'border-[#344b3a] bg-[#344b3a] text-white'
                                        : isCurrent
                                          ? 'border-[#344b3a] bg-[#344b3a] text-white ring-4 ring-[#d5e4cb]'
                                          : 'border-[#c3c8c1] bg-[#fbf9f4] text-[#737972]'
                                    }`}
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      {isCompleted ? 'check' : step.icon}
                                    </span>
                                  </div>

                                  <div className="relative z-10 min-w-0 bg-[#fbf9f4] md:w-full md:bg-transparent">
                                    <p
                                      className={`text-sm font-semibold ${
                                        isCurrent
                                          ? 'text-[#1e3425]'
                                          : isCompleted
                                            ? 'text-[#344b3a]'
                                            : 'text-[#737972]'
                                      }`}
                                    >
                                      {step.label}
                                    </p>

                                    <p className="mt-1 text-xs text-[#737972]">
                                      {isCompleted
                                        ? 'Completed'
                                        : isCurrent
                                          ? 'Current status'
                                          : 'Pending'}
                                    </p>
                                  </div>
                                </li>
                              )
                            })}
                          </ol>
                        </div>

                        <div className="border-t border-[#e4e2dd] pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-[#737972]">
                              Order placed: {formatDate(selectedOrder.createdAt)}
                            </p>

                            <p className="text-xs text-[#737972]">
                              Last updated: {formatDate(selectedOrder.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <article className="rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
                      <div className="mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-[#54624f]">
                          local_shipping
                        </span>

                        <h3 className="font-semibold text-[#1e3425]">
                          Shipping Details
                        </h3>
                      </div>

                      <p className="text-sm font-semibold text-[#1e3425]">
                        {selectedOrder.customer?.fullName || 'Customer'}
                      </p>

                      <p className="mt-1 text-sm text-[#424843]">
                        {selectedOrder.customer?.phone || 'No phone number recorded'}
                      </p>

                      <p className="mt-3 text-sm leading-6 text-[#596158]">
                        {getAddress(selectedOrder.deliveryAddress)}
                      </p>

                      <div className="mt-4 border-t border-[#e4e2dd] pt-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#737972]">
                          Delivery Method
                        </p>

                        <p className="mt-1 text-sm font-medium text-[#344b3a]">
                          {selectedOrder.deliveryMethod === 'express'
                            ? 'Express Delivery'
                            : 'Standard Delivery'}
                        </p>
                      </div>
                    </article>

                    <article className="rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
                      <div className="mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-[#54624f]">
                          receipt_long
                        </span>

                        <h3 className="font-semibold text-[#1e3425]">
                          Items Summary
                        </h3>
                      </div>

                      <div className="divide-y divide-[#e4e2dd] border-t border-[#e4e2dd]">
                        {selectedOrder.items?.map((item, index) => (
                          <div
                            key={`${selectedOrder._id}-${index}`}
                            className="flex items-center gap-3 py-3"
                          >
                            <div className="h-14 w-12 shrink-0 overflow-hidden rounded-md border border-[#e4e2dd] bg-[#efeee9]">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-[#737972]">
                                  <span className="material-symbols-outlined">
                                    image
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-[#1e3425]">
                                {item.name}
                              </p>

                              <p className="mt-1 text-xs text-[#737972]">
                                Qty: {item.quantity}
                              </p>
                            </div>

                            <p className="shrink-0 text-sm font-medium text-[#424843]">
                              {formatPeso(item.subtotal)}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-2 border-t border-[#e4e2dd] pt-3">
                        <div className="flex justify-between text-xs text-[#737972]">
                          <span>Subtotal</span>
                          <span>{formatPeso(selectedOrder.subtotal)}</span>
                        </div>

                        <div className="mt-2 flex justify-between text-xs text-[#737972]">
                          <span>Shipping Fee</span>
                          <span>{formatPeso(selectedOrder.shippingFee)}</span>
                        </div>

                        <div className="mt-3 flex justify-between border-t border-[#e4e2dd] pt-3 text-sm font-semibold text-[#1e3425]">
                          <span>Total</span>
                          <span>{formatPeso(selectedOrder.total)}</span>
                        </div>
                      </div>
                    </article>
                  </div>
                </>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default OrderTracker
