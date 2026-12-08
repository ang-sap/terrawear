import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const inputClass = 'w-full rounded-md border border-[#c3c8c1] bg-white px-3 py-2 text-sm text-[#1b1c19] outline-none transition-colors focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'

function stockLabel(stock) {
  if (stock === 0) return { label: 'Out of stock', className: 'bg-[#fff0ee] text-[#a52b2b]' }
  if (stock <= 5) return { label: 'Low stock', className: 'bg-[#fff6df] text-[#805900]' }
  return { label: 'In stock', className: 'bg-[#e9eee7] text-[#344b3a]' }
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
        const response = await apiRequest('/api/products', { auth: false })
        if (!isMounted) return
        setProducts(response.data)
        setStockValues(Object.fromEntries(response.data.map((product) => [product._id, String(product.stock)])))
      } catch (loadError) {
        if (isMounted) setError(loadError.message || 'Unable to load inventory.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initialize()

    return () => {
      isMounted = false
    }
  }, [])

  const lowStockCount = products.filter((product) => product.stock > 0 && product.stock <= 5).length
  const outOfStockCount = products.filter((product) => product.stock === 0).length
  const totalUnits = products.reduce((sum, product) => sum + Number(product.stock || 0), 0)

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch = !query || product.name.toLowerCase().includes(query) || (product.sku || '').toLowerCase().includes(query)
      const matchesFilter = filter === 'all' || (filter === 'low' && product.stock > 0 && product.stock <= 5) || (filter === 'out' && product.stock === 0) || (filter === 'available' && product.stock > 5)
      return matchesSearch && matchesFilter
    })
  }, [products, search, filter])

  const handleSaveStock = async (product) => {
    setError('')
    setMessage('')
    const stock = Number(stockValues[product._id])

    if (!Number.isInteger(stock) || stock < 0) {
      setError('Stock must be a whole number greater than or equal to zero.')
      return
    }

    try {
      setSavingId(product._id)
      const response = await apiRequest(`/api/products/${product._id}`, {
        method: 'PUT',
        body: JSON.stringify({ stock }),
      })
      setProducts((current) => current.map((item) => item._id === product._id ? response.data : item))
      setStockValues((current) => ({ ...current, [product._id]: String(response.data.stock) }))
      setMessage(`${product.name} inventory updated successfully.`)
    } catch (saveError) {
      setError(saveError.message || 'Unable to update stock.')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <div className="py-16 text-center text-sm text-[#737972]">Loading inventory...</div>

  return (
    <div className="space-y-6">
      <div className="border-b border-[#c3c8c1] pb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">Store operations</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">Inventory</h1>
        <p className="mt-2 text-sm text-[#596158]">Monitor the single TerraWear stock pool and update available quantities.</p>
      </div>

      {error && <p className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]" role="alert">{error}</p>}
      {message && <p className="rounded-md border border-[#b7c9ad] bg-[#edf4e9] px-4 py-3 text-sm text-[#1e3425]" role="status">{message}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#c3c8c1] bg-white p-5"><p className="text-sm text-[#737972]">Total units</p><p className="mt-2 text-3xl font-semibold text-[#1e3425]">{totalUnits.toLocaleString('en-PH')}</p></div>
        <div className="rounded-lg border border-[#c3c8c1] bg-white p-5"><p className="text-sm text-[#737972]">Low-stock products</p><p className="mt-2 text-3xl font-semibold text-[#805900]">{lowStockCount}</p></div>
        <div className="rounded-lg border border-[#c3c8c1] bg-white p-5"><p className="text-sm text-[#737972]">Out of stock</p><p className="mt-2 text-3xl font-semibold text-[#a52b2b]">{outOfStockCount}</p></div>
      </div>

      <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div><h2 className="text-lg font-semibold text-[#1e3425]">Stock levels</h2><p className="mt-1 text-sm text-[#737972]">Changes here are saved to the product record in MongoDB.</p></div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products or SKU" aria-label="Search inventory" />
            <select className={inputClass} value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter stock status">
              <option value="all">All stock levels</option>
              <option value="available">In stock</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#737972]">No products match this view.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr className="border-b border-[#e4e2dd] text-xs uppercase tracking-wide text-[#737972]"><th className="pb-3 pr-4 font-semibold">Product</th><th className="pb-3 pr-4 font-semibold">SKU</th><th className="pb-3 pr-4 font-semibold">Status</th><th className="pb-3 pr-4 font-semibold">Available units</th><th className="pb-3 font-semibold">Action</th></tr></thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const status = stockLabel(product.stock)
                  return (
                    <tr key={product._id} className="border-b border-[#efeee9] last:border-0">
                      <td className="py-4 pr-4"><div className="flex items-center gap-3"><div className="h-12 w-10 shrink-0 overflow-hidden rounded bg-[#efeee9]">{product.image ? <img src={product.image} alt={product.alt || product.name} className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-[#737972]"><span className="material-symbols-outlined">image</span></div>}</div><div><p className="font-semibold text-[#1e3425]">{product.name}</p><p className="mt-0.5 text-xs capitalize text-[#737972]">{product.category}</p></div></div></td>
                      <td className="py-4 pr-4 text-[#596158]">{product.sku || '—'}</td>
                      <td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>{status.label}</span></td>
                      <td className="py-4 pr-4"><input type="number" min="0" step="1" className={`${inputClass} max-w-28`} value={stockValues[product._id] ?? product.stock} onChange={(event) => setStockValues((current) => ({ ...current, [product._id]: event.target.value }))} aria-label={`Stock quantity for ${product.name}`}/></td>
                      <td className="py-4"><button type="button" onClick={() => handleSaveStock(product)} disabled={savingId === product._id || String(product.stock) === String(stockValues[product._id])} className="rounded-md bg-[#344b3a] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:bg-[#a5aaa2]">{savingId === product._id ? 'Saving...' : 'Save Stock'}</button></td>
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
