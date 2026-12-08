
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (date) => {
  if (!date) return '—'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '—'

  return parsedDate.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const statusStyles = {
  placed: 'bg-[#fff6df] text-[#805900]',
  processing: 'bg-[#efeee9] text-[#424843]',
  shipped: 'bg-[#e7edf3] text-[#3d566e]',
  completed: 'bg-[#e9eee7] text-[#344b3a]',
  cancelled: 'bg-[#fff0ee] text-[#a52b2b]',
}

const getStatusStyle = (status) =>
  statusStyles[status] || 'bg-[#efeee9] text-[#424843]'

const statCards = [
  {
    key: 'productCount',
    label: 'Total Products',
    icon: 'inventory_2',
    detail: 'Products in your catalog',
  },
  {
    key: 'totalUnits',
    label: 'Units in Stock',
    icon: 'warehouse',
    detail: 'Available product quantities',
  },
  {
    key: 'pendingOrders',
    label: 'Active Orders',
    icon: 'local_shipping',
    detail: 'Placed and processing orders',
  },
  {
    key: 'customerCount',
    label: 'Customers',
    icon: 'group',
    detail: 'Registered customer accounts',
  },
]

function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadDashboard = async () => {
      try {
        const [overviewResponse, productsResponse] = await Promise.all([
          apiRequest('/api/admin/overview'),
          apiRequest('/api/products', { auth: false }),
        ])

        if (!isMounted) return

        setOverview(overviewResponse.data)

        const alerts = productsResponse.data
          .filter((product) => Number(product.stock) <= 5)
          .sort((a, b) => Number(a.stock) - Number(b.stock))
          .slice(0, 5)

        setLowStockProducts(alerts)
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError.message || 'Unable to load dashboard information.'
          )
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      isMounted = false
    }
  }, [])

  const lowStockCount = lowStockProducts.filter(
    (product) => Number(product.stock) > 0
  ).length

  const outOfStockCount = lowStockProducts.filter(
    (product) => Number(product.stock) === 0
  ).length

  const today = new Date().toLocaleDateString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <p className="text-sm text-[#737972]">
          Loading store overview...
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
            TerraWear store overview
          </p>

          <h2 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
            Dashboard
          </h2>

          <p className="mt-2 text-sm text-[#596158]">
            A quick look at your storefront performance and daily operations.
          </p>

          <p className="mt-2 text-xs text-[#737972]">
            {today}
          </p>
        </div>

        <Link
          to="/admin/products"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-md bg-[#344b3a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
        >
          <span className="material-symbols-outlined text-[18px]">
            add
          </span>
          Add Product
        </Link>
      </section>

      {error && (
        <div
          className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
          role="alert"
        >
          {error}
        </div>
      )}

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Store statistics"
      >
        {statCards.map((card) => (
          <article
            key={card.key}
            className="flex min-h-[150px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-[#596158]">
                {card.label}
              </p>

              <span className="material-symbols-outlined text-[22px] text-[#54624f]">
                {card.icon}
              </span>
            </div>

            <div>
              <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
                {Number(overview?.[card.key] || 0).toLocaleString('en-PH')}
              </p>

              <p className="mt-1 text-xs text-[#737972]">
                {card.detail}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <article className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] xl:col-span-8">
          <div className="flex flex-col gap-2 border-b border-[#c3c8c1] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h3 className="text-lg font-semibold text-[#1e3425]">
                Recent Orders
              </h3>

              <p className="mt-1 text-sm text-[#737972]">
                The latest purchases from TerraWear customers.
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#344b3a] transition-colors hover:text-[#1e3425] hover:underline"
            >
              View all orders
              <span className="material-symbols-outlined text-[17px]">
                arrow_forward
              </span>
            </Link>
          </div>

          {!overview?.recentOrders?.length ? (
            <div className="px-5 py-14 text-center sm:px-6">
              <span className="material-symbols-outlined text-3xl text-[#a5aaa2]">
                receipt_long
              </span>

              <p className="mt-3 text-sm font-medium text-[#424843]">
                No orders yet
              </p>

              <p className="mt-1 text-xs text-[#737972]">
                Customer purchases will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4e2dd] bg-[#f5f4ee] text-[11px] uppercase tracking-wide text-[#737972]">
                    <th className="px-5 py-3 font-semibold sm:px-6">
                      Order ID
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      Customer
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      Date
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      Total
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {overview.recentOrders.map((order) => (
                    <tr
                      key={order._id}
                      className="border-b border-[#efeee9] transition-colors last:border-0 hover:bg-[#f5f4ee]"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#1e3425] sm:px-6">
                        {order.orderNumber}
                      </td>

                      <td className="max-w-[160px] truncate px-5 py-4 text-[#424843]">
                        {order.customer?.fullName || 'Customer'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#737972]">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-[#1b1c19]">
                        {formatPeso(order.total)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${getStatusStyle(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[#c3c8c1] px-5 py-5 sm:px-6">
            <div>
              <h3 className="text-lg font-semibold text-[#1e3425]">
                Low Stock Alerts
              </h3>

              <p className="mt-1 text-sm text-[#737972]">
                Products with five or fewer units.
              </p>
            </div>

            <span className="material-symbols-outlined text-[21px] text-[#805900]">
              warning
            </span>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="px-5 py-12 text-center sm:px-6">
              <span className="material-symbols-outlined text-3xl text-[#54624f]">
                check_circle
              </span>

              <p className="mt-3 text-sm font-medium text-[#344b3a]">
                Inventory looks good
              </p>

              <p className="mt-1 text-xs text-[#737972]">
                No products currently need a stock alert.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e4e2dd]">
              {lowStockProducts.map((product) => (
                <div
                  key={product._id}
                  className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md border border-[#e4e2dd] bg-[#efeee9]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.alt || product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#737972]">
                          <span className="material-symbols-outlined text-[20px]">
                            image
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1e3425]">
                        {product.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-[#737972]">
                        SKU: {product.sku || 'Not assigned'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      Number(product.stock) === 0
                        ? 'bg-[#fff0ee] text-[#a52b2b]'
                        : 'bg-[#fff6df] text-[#805900]'
                    }`}
                  >
                    {Number(product.stock) === 0
                      ? 'Out of stock'
                      : `${product.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[#c3c8c1] bg-[#f5f4ee] px-5 py-4 sm:px-6">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="text-[#737972]">
                Low stock: {lowStockCount}
              </span>

              <span className="text-[#737972]">
                Out of stock: {outOfStockCount}
              </span>
            </div>

            <Link
              to="/admin/inventory"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-4 py-2.5 text-sm font-semibold text-[#344b3a] transition-colors hover:border-[#82917b] hover:bg-[#efeee9]"
            >
              Manage Inventory
              <span className="material-symbols-outlined text-[17px]">
                arrow_forward
              </span>
            </Link>
          </div>
        </article>
      </section>

      <section className="rounded-lg border border-[#c3c8c1] bg-[#e9eee7] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
              Store management
            </p>

            <h3 className="mt-1 text-lg font-semibold text-[#1e3425]">
              Keep your storefront up to date.
            </h3>

            <p className="mt-1 text-sm text-[#596158]">
              Manage your product catalog and keep track of customer orders.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/products"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#344b3a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
            >
              <span className="material-symbols-outlined text-[17px]">
                inventory_2
              </span>
              Products
            </Link>

            <Link
              to="/admin/orders"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-4 py-2.5 text-sm font-semibold text-[#344b3a] transition-colors hover:bg-white"
            >
              <span className="material-symbols-outlined text-[17px]">
                receipt_long
              </span>
              Orders
            </Link>
          </div>
        </div>
      </section>

      <p className="text-xs leading-5 text-[#737972]">
        Order value is not displayed as confirmed revenue. Dashboard figures
        are based on the current product, inventory, order, and customer
        records.
      </p>

      {overview && (
        <div className="sr-only" aria-hidden="true">
          Total order value: {formatPeso(overview.totalOrderValue)}
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
