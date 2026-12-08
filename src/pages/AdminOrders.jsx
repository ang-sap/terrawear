
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const statuses = [
  'placed',
  'processing',
  'shipped',
  'completed',
  'cancelled',
]

const inputClass =
  'w-full rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'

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
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const loadOrders = async () => {
    const response = await apiRequest('/api/admin/orders')
    setOrders(response.data)
  }

  useEffect(() => {
    let isMounted = true

    const initialize = async () => {
      try {
        const response = await apiRequest('/api/admin/orders')

        if (isMounted) {
          setOrders(response.data)
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load orders.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    initialize()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        (order.orderNumber || '').toLowerCase().includes(query) ||
        (order.customer?.fullName || '').toLowerCase().includes(query) ||
        (order.customer?.email || '').toLowerCase().includes(query)

      const matchesStatus =
        filter === 'all' || order.status === filter

      return matchesSearch && matchesStatus
    })
  }, [orders, search, filter])

  const handleStatusChange = async (order, status) => {
    if (status === order.status) return

    if (status === 'cancelled') {
      const confirmed = window.confirm(
        `Cancel order ${order.orderNumber}? Its product quantities will be returned to available inventory.`
      )

      if (!confirmed) return
    }

    setError('')
    setMessage('')

    try {
      setUpdatingId(order._id)

      const response = await apiRequest(
        `/api/admin/orders/${order._id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      )

      await loadOrders()

      setMessage(response.message || 'Order status updated.')
    } catch (updateError) {
      setError(updateError.message || 'Unable to update order status.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#737972]">
        Loading orders...
      </div>
    )
  }

  return (
    <div className="space-y-7 text-[#1b1c19]">
      <section className="border-b border-[#c3c8c1] pb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
          Store management
        </p>

        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
          Orders
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
          Review customer purchases, manage fulfillment, and monitor
          order status.
        </p>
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

      {message && (
        <div
          className="flex items-start gap-2 rounded-md border border-[#b7c9ad] bg-[#edf4e9] px-4 py-3 text-sm text-[#1e3425]"
          role="status"
        >
          <span className="material-symbols-outlined text-[19px]">
            check_circle
          </span>
          <p>{message}</p>
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
        <div className="flex flex-col gap-4 border-b border-[#c3c8c1] px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1e3425]">
              All Orders
              <span className="ml-2 text-sm font-normal text-[#737972]">
                ({orders.length})
              </span>
            </h2>

            <p className="mt-1 text-sm text-[#737972]">
              View and manage customer orders from your storefront.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-[#737972]">
                search
              </span>

              <input
                className={`${inputClass} pl-10`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order or customer"
                aria-label="Search orders"
              />
            </div>

            <select
              className={inputClass}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter order status"
            >
              <option value="all">All Statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e2dd] bg-white px-5 py-3 sm:px-6">
          <p className="text-xs text-[#737972]">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>

          <p className="text-xs text-[#737972]">
            Orders are sorted by latest purchase.
          </p>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <span className="material-symbols-outlined text-4xl text-[#737972]">
              receipt_long
            </span>

            <p className="mt-3 font-semibold text-[#1e3425]">
              No orders found
            </p>

            <p className="mt-1 text-sm text-[#737972]">
              No orders match your search or selected status.
            </p>

            {search || filter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setFilter('all')
                }}
                className="mt-4 text-sm font-semibold text-[#344b3a] underline underline-offset-4 hover:text-[#1e3425]"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4 p-5 sm:p-6">
            {filteredOrders.map((order) => (
              <article
                key={order._id}
                className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-white"
              >
                <div className="flex flex-col gap-4 border-b border-[#e4e2dd] p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#1e3425]">
                        {order.orderNumber}
                      </p>

                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                          statusStyles[order.status] ||
                          'bg-[#efeee9] text-[#424843]'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#737972]">
                      {formatDate(order.createdAt)}
                    </p>

                    <div className="mt-3">
                      <p className="text-sm font-medium text-[#424843]">
                        {order.customer?.fullName || 'Customer'}
                      </p>

                      <p className="mt-1 break-all text-xs text-[#737972]">
                        {order.customer?.email}
                      </p>

                      <p className="mt-1 text-xs text-[#737972]">
                        {order.customer?.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-4 sm:justify-end">
                    <div>
                      <p className="text-xs text-[#737972]">
                        Order Total
                      </p>

                      <p className="mt-1 text-xl font-semibold text-[#1e3425]">
                        {formatPeso(order.total)}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor={`status-${order._id}`}
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#737972]"
                      >
                        Update Status
                      </label>

                      <select
                        id={`status-${order._id}`}
                        className={`${inputClass} min-w-[145px]`}
                        value={order.status}
                        disabled={
                          updatingId === order._id ||
                          ['cancelled', 'completed'].includes(order.status)
                        }
                        onChange={(event) =>
                          handleStatusChange(order, event.target.value)
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>

                      {updatingId === order._id && (
                        <p className="mt-1 text-[11px] text-[#737972]">
                          Updating order...
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 md:grid-cols-[1fr_280px]">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[19px] text-[#54624f]">
                        shopping_bag
                      </span>

                      <h3 className="text-sm font-semibold text-[#1e3425]">
                        Order Items
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {order.items?.map((item, index) => (
                        <div
                          key={`${order._id}-${index}`}
                          className="flex items-start justify-between gap-3 border-b border-[#efeee9] pb-3 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#344b3a]">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-[#737972]">
                              {item.sku || 'No SKU'} · Quantity {item.quantity}
                            </p>

                            <p className="mt-1 text-xs text-[#737972]">
                              Unit price: {formatPeso(item.unitPrice)}
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-semibold text-[#1b1c19]">
                            {formatPeso(item.subtotal)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 border-t border-[#e4e2dd] pt-3">
                      <div className="flex justify-between gap-3 text-xs text-[#737972]">
                        <span>Subtotal</span>
                        <span>{formatPeso(order.subtotal)}</span>
                      </div>

                      <div className="mt-2 flex justify-between gap-3 text-xs text-[#737972]">
                        <span>Shipping Fee</span>
                        <span>{formatPeso(order.shippingFee)}</span>
                      </div>

                      <div className="mt-3 flex justify-between gap-3 border-t border-[#e4e2dd] pt-3 text-sm font-semibold text-[#1e3425]">
                        <span>Total</span>
                        <span>{formatPeso(order.total)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-md bg-[#fbf9f4] p-4">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[19px] text-[#54624f]">
                        local_shipping
                      </span>

                      <h3 className="text-sm font-semibold text-[#1e3425]">
                        Delivery Details
                      </h3>
                    </div>

                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#737972]">
                      Delivery Address
                    </p>

                    <p className="mt-2 text-sm leading-6 text-[#424843]">
                      {order.deliveryAddress?.streetAddress}
                      {order.deliveryAddress?.apartment
                        ? `, ${order.deliveryAddress.apartment}`
                        : ''}
                      {order.deliveryAddress?.city
                        ? `, ${order.deliveryAddress.city}`
                        : ''}
                      {order.deliveryAddress?.state
                        ? `, ${order.deliveryAddress.state}`
                        : ''}
                      {order.deliveryAddress?.postalCode
                        ? ` ${order.deliveryAddress.postalCode}`
                        : ''}
                    </p>

                    <div className="mt-4 border-t border-[#e4e2dd] pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#737972]">
                        Delivery Method
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-sm font-medium capitalize text-[#344b3a]">
                        <span className="material-symbols-outlined text-[18px]">
                          {order.deliveryMethod === 'express'
                            ? 'bolt'
                            : 'local_shipping'}
                        </span>

                        {order.deliveryMethod === 'express'
                          ? 'Express Delivery'
                          : 'Standard Delivery'}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminOrders
