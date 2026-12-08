import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'

const statuses = ['placed', 'processing', 'shipped', 'completed', 'cancelled']
const inputClass = 'rounded-md border border-[#c3c8c1] bg-white px-3 py-2 text-xs text-[#1b1c19] outline-none focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'
const formatPeso = (amount) => `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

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
        if (isMounted) setOrders(response.data)
      } catch (loadError) {
        if (isMounted) setError(loadError.message || 'Unable to load orders.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    initialize()
    return () => { isMounted = false }
  }, [])

  const filteredOrders = orders.filter((order) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || (order.orderNumber || '').toLowerCase().includes(query) || (order.customer?.fullName || '').toLowerCase().includes(query) || (order.customer?.email || '').toLowerCase().includes(query)
    const matchesStatus = filter === 'all' || order.status === filter
    return matchesSearch && matchesStatus
  })

  const handleStatusChange = async (order, status) => {
    if (status === order.status) return

    if (status === 'cancelled') {
      const confirmed = window.confirm(`Cancel order ${order.orderNumber}? Its product quantities will be returned to available inventory.`)
      if (!confirmed) return
    }

    setError('')
    setMessage('')
    try {
      setUpdatingId(order._id)
      const response = await apiRequest(`/api/admin/orders/${order._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      await loadOrders()
      setMessage(response.message || 'Order status updated.')
    } catch (updateError) {
      setError(updateError.message || 'Unable to update order status.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) return <div className="py-16 text-center text-sm text-[#737972]">Loading orders...</div>

  return (
    <div className="space-y-6">
      <div className="border-b border-[#c3c8c1] pb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">Store operations</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">Orders</h1>
        <p className="mt-2 text-sm text-[#596158]">Review customer purchases and update their fulfillment status.</p>
      </div>

      {error && <p className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]" role="alert">{error}</p>}
      {message && <p className="rounded-md border border-[#b7c9ad] bg-[#edf4e9] px-4 py-3 text-sm text-[#1e3425]" role="status">{message}</p>}

      <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div><h2 className="text-lg font-semibold text-[#1e3425]">All Orders <span className="text-sm font-normal text-[#737972]">({orders.length})</span></h2><p className="mt-1 text-sm text-[#737972]">Order totals are calculated by the server from current product records at checkout.</p></div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><input className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order or customer" aria-label="Search orders"/><select className={inputClass} value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter order status"><option value="all">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}</select></div>
        </div>

        {filteredOrders.length === 0 ? <div className="py-12 text-center text-sm text-[#737972]">No orders found.</div> : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <article key={order._id} className="rounded-lg border border-[#e4e2dd] bg-[#fbf9f4] p-4 sm:p-5">
                <div className="flex flex-col gap-3 border-b border-[#e4e2dd] pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div><p className="font-semibold text-[#1e3425]">{order.orderNumber}</p><p className="mt-1 text-xs text-[#737972]">{new Date(order.createdAt).toLocaleString('en-PH')}</p><p className="mt-2 text-sm text-[#424843]">{order.customer?.fullName} · {order.customer?.email}</p><p className="mt-1 text-xs text-[#737972]">{order.customer?.phone}</p></div>
                  <div className="flex flex-wrap items-center gap-3 sm:justify-end"><div className="text-left sm:text-right"><p className="text-xs text-[#737972]">Order total</p><p className="text-lg font-semibold text-[#1e3425]">{formatPeso(order.total)}</p></div><div><label htmlFor={`status-${order._id}`} className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#737972]">Status</label><select id={`status-${order._id}`} className={inputClass} value={order.status} disabled={updatingId === order._id || ['cancelled', 'completed'].includes(order.status)} onChange={(event) => handleStatusChange(order, event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}</select></div></div>
                </div>
                <div className="grid grid-cols-1 gap-3 pt-4 md:grid-cols-[1fr_280px]">
                  <div className="space-y-2">{order.items?.map((item, index) => <div key={`${order._id}-${index}`} className="flex items-center justify-between gap-3 text-sm"><div className="min-w-0"><p className="truncate font-medium text-[#344b3a]">{item.name}</p><p className="text-xs text-[#737972]">{item.sku || 'No SKU'} · Qty {item.quantity}</p></div><p className="shrink-0 text-[#424843]">{formatPeso(item.subtotal)}</p></div>)}</div>
                  <div className="border-t border-[#e4e2dd] pt-3 text-xs text-[#596158] md:border-l md:border-t-0 md:pl-4 md:pt-0"><p className="font-semibold text-[#344b3a]">Delivery address</p><p className="mt-1 leading-5">{order.deliveryAddress?.streetAddress}{order.deliveryAddress?.apartment ? `, ${order.deliveryAddress.apartment}` : ''}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} {order.deliveryAddress?.postalCode}</p><p className="mt-2">{order.deliveryMethod === 'express' ? 'Express delivery' : 'Standard delivery'}</p></div>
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
