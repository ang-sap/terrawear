import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'

const formatPeso = (amount) => `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const statCards = [
  { key: 'productCount', label: 'Total Products', icon: 'inventory_2', detail: 'Products in the TerraWear catalog' },
  { key: 'totalUnits', label: 'Units in Stock', icon: 'warehouse', detail: 'Combined available inventory' },
  { key: 'orderCount', label: 'Total Orders', icon: 'receipt_long', detail: 'All orders recorded' },
  { key: 'customerCount', label: 'Customers', icon: 'group', detail: 'Registered customer accounts' },
]

function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadOverview = async () => {
      try {
        const response = await apiRequest('/api/admin/overview')
        if (isMounted) setOverview(response.data)
      } catch (loadError) {
        if (isMounted) setError(loadError.message || 'Unable to load dashboard data.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadOverview()

    return () => {
      isMounted = false
    }
  }, [])

  if (loading) {
    return <div className="py-16 text-center text-sm text-[#737972]">Loading store overview...</div>
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">TerraWear store overview</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-[#596158]">A quick view of your brand's products, inventory, orders, and customers.</p>
        </div>
        <Link to="/admin/products" className="inline-flex w-fit items-center gap-2 rounded-md bg-[#344b3a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]">
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add Product
        </Link>
      </div>

      {error && <div className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]" role="alert">{error}</div>}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Store statistics">
        {statCards.map((card) => (
          <article key={card.key} className="rounded-lg border border-[#c3c8c1] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#596158]">{card.label}</p>
              <span className="material-symbols-outlined text-[21px] text-[#54624f]">{card.icon}</span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#1e3425]" tabIndex="0">{Number(overview?.[card.key] || 0).toLocaleString('en-PH')}</p>
            <p className="mt-1 text-xs text-[#737972]">{card.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#1e3425]">Recent Orders</h2>
              <p className="mt-1 text-sm text-[#737972]">The latest purchases from TerraWear customers.</p>
            </div>
            <Link to="/admin/orders" className="text-sm font-semibold text-[#344b3a] hover:underline">View all</Link>
          </div>

          {!overview?.recentOrders?.length ? (
            <div className="rounded-md bg-[#f5f4ee] px-4 py-10 text-center text-sm text-[#737972]">No orders have been placed yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4e2dd] text-xs uppercase tracking-wide text-[#737972]">
                    <th className="pb-3 pr-4 font-semibold">Order</th>
                    <th className="pb-3 pr-4 font-semibold">Customer</th>
                    <th className="pb-3 pr-4 font-semibold">Total</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentOrders.map((order) => (
                    <tr key={order._id} className="border-b border-[#efeee9] last:border-0">
                      <td className="py-3 pr-4 font-semibold text-[#1e3425]">{order.orderNumber}</td>
                      <td className="py-3 pr-4 text-[#424843]">{order.customer?.fullName || 'Customer'}</td>
                      <td className="py-3 pr-4 font-medium text-[#1b1c19]">{formatPeso(order.total)}</td>
                      <td className="py-3"><span className="rounded-full bg-[#efeee9] px-2.5 py-1 text-xs font-medium capitalize text-[#424843]">{order.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#1e3425]">Store Snapshot</h2>
          <p className="mt-1 text-sm text-[#737972]">Inventory and order activity.</p>
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#596158]">Low-stock products</span><span className="font-semibold text-[#956400]">{overview?.lowStockProducts || 0}</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#596158]">Out of stock</span><span className="font-semibold text-[#ba1a1a]">{overview?.outOfStockProducts || 0}</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#596158]">Pending orders</span><span className="font-semibold text-[#1e3425]">{overview?.pendingOrders || 0}</span></div>
            <div className="border-t border-[#e4e2dd] pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#737972]">Total order value</p>
              <p className="mt-1 text-2xl font-semibold text-[#1e3425]">{formatPeso(overview?.totalOrderValue)}</p>
              <p className="mt-1 text-xs text-[#737972]">Excludes cancelled orders; not payment-confirmed revenue.</p>
            </div>
          </div>
          <Link to="/admin/inventory" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#c3c8c1] px-4 py-2.5 text-sm font-semibold text-[#344b3a] transition-colors hover:bg-[#f5f4ee]">
            Review Inventory
            <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
          </Link>
        </article>
      </section>

      <section className="rounded-lg border border-[#c3c8c1] bg-[#e9eee7] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined mt-0.5 text-[24px] text-[#344b3a]">storefront</span>
            <div>
              <h2 className="font-semibold text-[#1e3425]">One store. One catalog. One inventory.</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#596158]">All products and orders belong to TerraWear. Use the admin tools to maintain the brand's catalog and stock in one place.</p>
            </div>
          </div>
          <Link to="/shop" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#344b3a] hover:underline">Open storefront <span className="material-symbols-outlined text-[17px]">open_in_new</span></Link>
        </div>
      </section>
    </div>
  )
}

export default AdminDashboard
