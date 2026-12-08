
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const inputClass =
  'w-full rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'

function stockLabel(stock) {
  if (stock === 0) {
    return {
      label: 'Out of stock',
      className: 'bg-[#fff0ee] text-[#a52b2b]',
      dot: 'bg-[#ba1a1a]',
    }
  }

  if (stock <= 5) {
    return {
      label: 'Low stock',
      className: 'bg-[#fff6df] text-[#805900]',
      dot: 'bg-[#956400]',
    }
  }

  return {
    label: 'In stock',
    className: 'bg-[#e9eee7] text-[#344b3a]',
    dot: 'bg-[#54624f]',
  }
}

function AdminInventory() {
  const [products, setProducts] = useState([])
  const [stockValues, setStockValues] = useState({})
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    const initialize = async () => {
      try {
        const response = await apiRequest('/api/products', {
          auth: false,
        })

        if (!isMounted) return

        setProducts(response.data)

        setStockValues(
          Object.fromEntries(
            response.data.map((product) => [
              product._id,
              String(product.stock),
            ])
          )
        )
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load inventory.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initialize()

    return () => {
      isMounted = false
    }
  }, [])

  const lowStockCount = products.filter(
    (product) =>
      Number(product.stock) > 0 && Number(product.stock) <= 5
  ).length

  const outOfStockCount = products.filter(
    (product) => Number(product.stock) === 0
  ).length

  const totalUnits = products.reduce(
    (sum, product) => sum + Number(product.stock || 0),
    0
  )

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        (product.sku || '').toLowerCase().includes(query)

      const stock = Number(product.stock)

      const matchesFilter =
        filter === 'all' ||
        (filter === 'available' && stock > 5) ||
        (filter === 'low' && stock > 0 && stock <= 5) ||
        (filter === 'out' && stock === 0)

      return matchesSearch && matchesFilter
    })
  }, [products, search, filter])

  const handleSaveStock = async (product) => {
    setError('')
    setMessage('')

    const stock = Number(stockValues[product._id])

    if (!Number.isInteger(stock) || stock < 0) {
      setError(
        'Stock must be a whole number greater than or equal to zero.'
      )
      return
    }

    try {
      setSavingId(product._id)

      const response = await apiRequest(
        `/api/products/${product._id}`,
        {
          method: 'PUT',
          body: JSON.stringify({ stock }),
        }
      )

      setProducts((current) =>
        current.map((item) =>
          item._id === product._id ? response.data : item
        )
      )

      setStockValues((current) => ({
        ...current,
        [product._id]: String(response.data.stock),
      }))

      setMessage(
        `${product.name} inventory updated successfully.`
      )
    } catch (saveError) {
      setError(saveError.message || 'Unable to update stock.')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#737972]">
        Loading inventory...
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
          Inventory
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
          Monitor available product quantities and keep your TerraWear
          inventory updated.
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

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        aria-label="Inventory statistics"
      >
        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Total Units
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              warehouse
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
              {totalUnits.toLocaleString('en-PH')}
            </p>
            <p className="mt-1 text-xs text-[#737972]">
              Combined available quantities
            </p>
          </div>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Low-stock Products
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#805900]">
              warning
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#805900]">
              {lowStockCount}
            </p>
            <p className="mt-1 text-xs text-[#737972]">
              Products with five or fewer units
            </p>
          </div>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Out of Stock
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#ba1a1a]">
              production_quantity_limits
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#a52b2b]">
              {outOfStockCount}
            </p>
            <p className="mt-1 text-xs text-[#737972]">
              Products with zero available units
            </p>
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
        <div className="flex flex-col gap-4 border-b border-[#c3c8c1] px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1e3425]">
              Stock Levels
            </h2>

            <p className="mt-1 text-sm text-[#737972]">
              Update quantities directly from your product records.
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
                placeholder="Search products or SKU"
                aria-label="Search inventory"
              />
            </div>

            <select
              className={inputClass}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter stock status"
            >
              <option value="all">All Stock Levels</option>
              <option value="available">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e2dd] bg-white px-5 py-3 sm:px-6">
          <p className="text-xs text-[#737972]">
            Showing {filteredProducts.length} of {products.length} products
          </p>

          <p className="text-xs text-[#737972]">
            Low-stock threshold: 5 units
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <span className="material-symbols-outlined text-4xl text-[#737972]">
              inventory_2
            </span>

            <p className="mt-3 font-semibold text-[#1e3425]">
              No products found
            </p>

            <p className="mt-1 text-sm text-[#737972]">
              No products match your search or selected stock filter.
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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e2dd] bg-[#f5f4ee] text-[11px] uppercase tracking-wide text-[#737972]">
                  <th className="px-5 py-3 font-semibold sm:px-6">
                    Product
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    SKU
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    Available Units
                  </th>
                  <th className="px-5 py-3 font-semibold sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const status = stockLabel(Number(product.stock))

                  return (
                    <tr
                      key={product._id}
                      className="border-b border-[#efeee9] transition-colors last:border-0 hover:bg-white"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-[#e4e2dd] bg-[#efeee9]">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.alt || product.name}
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

                          <div className="min-w-0">
                            <p className="font-semibold text-[#1e3425]">
                              {product.name}
                            </p>

                            <p className="mt-1 text-xs capitalize text-[#737972]">
                              {product.category}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-[#596158]">
                        {product.sku || '—'}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          className={`${inputClass} max-w-28`}
                          value={
                            stockValues[product._id] ?? product.stock
                          }
                          onChange={(event) =>
                            setStockValues((current) => ({
                              ...current,
                              [product._id]: event.target.value,
                            }))
                          }
                          aria-label={`Stock quantity for ${product.name}`}
                        />
                      </td>

                      <td className="px-5 py-4 sm:px-6">
                        <button
                          type="button"
                          onClick={() => handleSaveStock(product)}
                          disabled={
                            savingId === product._id ||
                            String(product.stock) ===
                              String(stockValues[product._id])
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#344b3a] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:bg-[#a5aaa2]"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {savingId === product._id
                              ? 'sync'
                              : 'save'}
                          </span>

                          {savingId === product._id
                            ? 'Saving...'
                            : 'Save Stock'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminInventory
