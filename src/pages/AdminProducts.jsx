
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, getStoredSession } from '../services/api'

const categories = [
  { value: 'tops', label: 'Tops' },
  { value: 'knitwear', label: 'Knitwear' },
  { value: 'bottoms', label: 'Bottoms' },
  { value: 'outerwear', label: 'Outerwear' },
]

const emptyForm = {
  name: '',
  sku: '',
  category: 'tops',
  material: '',
  description: '',
  price: '',
  image: '',
  alt: '',
  stock: '0',
}

const inputClass =
  'w-full rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'

const labelClass = 'mb-1.5 block text-sm font-medium text-[#424843]'

const formatPeso = (amount) =>
  `₱${Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function AdminProducts() {
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const loadProducts = async () => {
    const response = await apiRequest('/api/products', { auth: false })
    setProducts(response.data)
  }

  useEffect(() => {
    let isMounted = true

    const initialize = async () => {
      const session = getStoredSession()

      if (!session.token) {
        navigate('/login', { replace: true })
        return
      }

      try {
        const accountResponse = await apiRequest('/api/auth/me')

        if (!isMounted) return

        session.storage.setItem('user', JSON.stringify(accountResponse.data))

        if (accountResponse.data.role !== 'admin') {
          navigate('/shop', { replace: true })
          return
        }

        setAuthorized(true)

        const productResponse = await apiRequest('/api/products', {
          auth: false,
        })

        if (isMounted) setProducts(productResponse.data)
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError.message || 'Unable to load product management.'
          )

          if (loadError.status === 401) {
            navigate('/login', { replace: true })
          }
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initialize()

    return () => {
      isMounted = false
    }
  }, [navigate])

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        (product.sku || '').toLowerCase().includes(normalizedSearch)

      const matchesCategory =
        categoryFilter === 'all' || product.category === categoryFilter

      return matchesSearch && matchesCategory
    })
  }, [products, search, categoryFilter])

  const lowStockCount = products.filter(
    (product) => product.stock > 0 && product.stock <= 5
  ).length

  const outOfStockCount = products.filter(
    (product) => product.stock === 0
  ).length

  const totalUnits = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  )

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const startCreate = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const startEdit = (product) => {
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || 'tops',
      material: product.material || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      image: product.image || '',
      alt: product.alt || '',
      stock: String(product.stock ?? 0),
    })

    setEditingId(product._id)
    setError('')
    setMessage('')
    setShowForm(true)

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cancelForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    const payload = {
      ...form,
      name: form.name.trim(),
      sku: form.sku.trim(),
      material: form.material.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      image: form.image.trim(),
      alt: form.alt.trim(),
    }

    if (
      !payload.name ||
      !payload.category ||
      !payload.description ||
      !payload.material
    ) {
      setError('Please complete all required product fields.')
      return
    }

    if (!Number.isFinite(payload.price) || payload.price < 0) {
      setError('Enter a valid product price.')
      return
    }

    if (!Number.isInteger(payload.stock) || payload.stock < 0) {
      setError('Stock must be a whole number greater than or equal to zero.')
      return
    }

    try {
      setSaving(true)

      const response = await apiRequest(
        editingId ? `/api/products/${editingId}` : '/api/products',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        }
      )

      await loadProducts()

      setMessage(
        response.message ||
          (editingId ? 'Product updated.' : 'Product added.')
      )

      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
    } catch (saveError) {
      setError(saveError.message || 'Unable to save product.')

      if (saveError.status === 401) {
        navigate('/login', { replace: true })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Delete ${product.name}? This cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      const response = await apiRequest(`/api/products/${product._id}`, {
        method: 'DELETE',
      })

      await loadProducts()
      setMessage(response.message || 'Product deleted successfully.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete product.')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#737972]">
        Loading product management...
      </div>
    )
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-[900px] py-16 text-center">
        <p className="text-sm text-[#424843]">
          {error || 'Checking administrator access...'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-7 text-[#1b1c19]">
      <section className="flex flex-col gap-4 border-b border-[#c3c8c1] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
            Store management
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
            Products
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
            Manage your TerraWear collection, product information, pricing,
            and available stock.
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-md bg-[#344b3a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
        >
          <span className="material-symbols-outlined text-[18px]">
            add
          </span>
          Add Product
        </button>
      </section>

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        aria-label="Product statistics"
      >
        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Total Products
            </p>
            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              inventory_2
            </span>
          </div>

          <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
            {products.length.toLocaleString('en-PH')}
          </p>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Available Units
            </p>
            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              warehouse
            </span>
          </div>

          <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
            {totalUnits.toLocaleString('en-PH')}
          </p>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Stock Alerts
            </p>
            <span className="material-symbols-outlined text-[21px] text-[#805900]">
              warning
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
              {lowStockCount + outOfStockCount}
            </p>

            <p className="mt-1 text-xs text-[#737972]">
              {lowStockCount} low stock · {outOfStockCount} out of stock
            </p>
          </div>
        </article>
      </section>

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

      {error && !showForm && (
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

      {showForm && (
        <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
          <div className="flex items-center justify-between gap-3 border-b border-[#c3c8c1] px-5 py-5 sm:px-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#54624f]">
                Product details
              </p>

              <h2 className="mt-1 text-xl font-semibold text-[#1e3425]">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>

              <p className="mt-1 text-sm text-[#737972]">
                Product information and inventory are saved to your store.
              </p>
            </div>

            <button
              type="button"
              onClick={cancelForm}
              disabled={saving}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#c3c8c1] text-[#596158] transition-colors hover:bg-[#efeee9] hover:text-[#1e3425] disabled:opacity-50"
              aria-label="Close product form"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-5 p-5 sm:p-7 md:grid-cols-2"
          >
            <div>
              <label className={labelClass} htmlFor="product-name">
                Product Name <span className="text-[#ba1a1a]">*</span>
              </label>

              <input
                id="product-name"
                name="name"
                value={form.name}
                onChange={updateField}
                className={inputClass}
                placeholder="Organic Cotton Relaxed Tee"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-sku">
                SKU
              </label>

              <input
                id="product-sku"
                name="sku"
                value={form.sku}
                onChange={updateField}
                className={inputClass}
                placeholder="Leave blank to generate automatically"
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-category">
                Category <span className="text-[#ba1a1a]">*</span>
              </label>

              <select
                id="product-category"
                name="category"
                value={form.category}
                onChange={updateField}
                className={inputClass}
                required
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="product-material">
                Material <span className="text-[#ba1a1a]">*</span>
              </label>

              <input
                id="product-material"
                name="material"
                value={form.material}
                onChange={updateField}
                className={inputClass}
                placeholder="100% GOTS Organic Cotton"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-price">
                Price (PHP) <span className="text-[#ba1a1a]">*</span>
              </label>

              <input
                id="product-price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={updateField}
                className={inputClass}
                placeholder="1890"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-stock">
                Available Stock <span className="text-[#ba1a1a]">*</span>
              </label>

              <input
                id="product-stock"
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={updateField}
                className={inputClass}
                placeholder="10"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass} htmlFor="product-description">
                Description <span className="text-[#ba1a1a]">*</span>
              </label>

              <textarea
                id="product-description"
                name="description"
                value={form.description}
                onChange={updateField}
                className={`${inputClass} min-h-28 resize-y`}
                placeholder="Describe the product..."
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass} htmlFor="product-image">
                Product Image URL
              </label>

              <input
                id="product-image"
                name="image"
                type="url"
                value={form.image}
                onChange={updateField}
                className={inputClass}
                placeholder="https://example.com/product-image.jpg"
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass} htmlFor="product-alt">
                Image Description
              </label>

              <input
                id="product-alt"
                name="alt"
                value={form.alt}
                onChange={updateField}
                className={inputClass}
                placeholder="A short description of the product image"
              />
            </div>

            {error && (
              <p
                className="flex items-start gap-2 text-sm text-[#ba1a1a] md:col-span-2"
                role="alert"
              >
                <span className="material-symbols-outlined text-[18px]">
                  error
                </span>
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-[#e4e2dd] pt-5 md:col-span-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cancelForm}
                disabled={saving}
                className="rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-5 py-2.5 text-sm font-medium text-[#424843] transition-colors hover:bg-[#efeee9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-[#344b3a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save Changes'
                    : 'Create Product'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
        <div className="flex flex-col gap-4 border-b border-[#c3c8c1] px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1e3425]">
              Product Catalog
            </h2>

            <p className="mt-1 text-sm text-[#737972]">
              {filteredProducts.length} of {products.length} products
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-[#737972]">
                search
              </span>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${inputClass} pl-10`}
                placeholder="Search name or SKU"
                aria-label="Search products"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter products by category"
            >
              <option value="all">All Categories</option>

              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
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
              Add a product or adjust your search and category filter.
            </p>

            {search || categoryFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('all')
                }}
                className="mt-4 text-sm font-semibold text-[#344b3a] underline underline-offset-4 hover:text-[#1e3425]"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <article
                key={product._id}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#c3c8c1] bg-white transition-colors hover:border-[#82917b]"
              >
                <div className="flex gap-4 p-4">
                  <div className="h-28 w-24 shrink-0 overflow-hidden rounded-md bg-[#efeee9]">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.alt || product.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#737972]">
                        <span className="material-symbols-outlined text-3xl">
                          image
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#54624f]">
                      {product.category}
                    </p>

                    <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-[#1e3425]">
                      {product.name}
                    </h3>

                    <p className="mt-1 text-xs text-[#737972]">
                      SKU: {product.sku || 'Not assigned'}
                    </p>

                    <p className="mt-2 text-sm font-semibold text-[#1b1c19]">
                      {formatPeso(product.price)}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e2dd] bg-[#fbf9f4] px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      product.stock === 0
                        ? 'text-[#ba1a1a]'
                        : product.stock <= 5
                          ? 'text-[#956400]'
                          : 'text-[#344b3a]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        product.stock === 0
                          ? 'bg-[#ba1a1a]'
                          : product.stock <= 5
                            ? 'bg-[#956400]'
                            : 'bg-[#54624f]'
                      }`}
                    />
                    {product.stock === 0
                      ? 'Out of stock'
                      : `${product.stock} in stock`}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#c3c8c1] bg-white px-3 py-1.5 text-xs font-semibold text-[#344b3a] transition-colors hover:bg-[#efeee9]"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        edit
                      </span>
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#e7b6b2] bg-white px-3 py-1.5 text-xs font-semibold text-[#ba1a1a] transition-colors hover:bg-[#fff7f6]"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        delete
                      </span>
                      Delete
                    </button>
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

export default AdminProducts
