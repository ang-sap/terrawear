
import { useEffect, useMemo, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { apiRequest } from '../services/api'

const categories = [
  { label: 'Tops & Shirts', value: 'tops' },
  { label: 'Knitwear', value: 'knitwear' },
  { label: 'Bottoms', value: 'bottoms' },
  { label: 'Outerwear', value: 'outerwear' },
]

const formatPeso = (amount) =>
  `₱${Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function Shop() {
  const [products, setProducts] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [sortOrder, setSortOrder] = useState('featured')
  const [addedProduct, setAddedProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cartMessage, setCartMessage] = useState('')

  const {
    addToCart,
    syncProducts,
    isCartLoading,
    isCartSaving,
  } = useCart()

  useEffect(() => {
    let isMounted = true

    const loadProducts = async () => {
      try {
        const response = await apiRequest('/api/products', {
          auth: false,
        })

        const normalizedProducts = response.data.map((product) => ({
          ...product,
          id: String(product._id),
          alt: product.alt || product.name,
        }))

        if (isMounted) {
          setProducts(normalizedProducts)
          syncProducts(normalizedProducts)
          setError('')
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load products.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadProducts()

    return () => {
      isMounted = false
    }
  }, [syncProducts])

  const categoryOptions = useMemo(
    () => [
      {
        label: 'All',
        value: 'all',
        count: products.length,
      },
      ...categories.map((category) => ({
        ...category,
        count: products.filter(
          (product) => product.category === category.value
        ).length,
      })),
    ],
    [products]
  )

  const filteredProducts = useMemo(() => {
    const filtered =
      activeCategory === 'all'
        ? [...products]
        : products.filter(
            (product) => product.category === activeCategory
          )

    if (sortOrder === 'price-asc') {
      filtered.sort((a, b) => Number(a.price) - Number(b.price))
    } else if (sortOrder === 'price-desc') {
      filtered.sort((a, b) => Number(b.price) - Number(a.price))
    } else if (sortOrder === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name))
    }

    return filtered
  }, [products, activeCategory, sortOrder])

  const handleAddToCart = async (product) => {
    const result = await addToCart(product)

    if (!result.success) {
      setCartMessage(result.message)
      return
    }

    setCartMessage('')
    setAddedProduct(product.id)
    window.setTimeout(() => setAddedProduct(null), 1500)
  }

  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#1b1c19]">
      <main className="mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-14">

        <section className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#54624f]">
            Mindfully Crafted Collection
          </p>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
            Shop Sustainable Essentials
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#626b60] sm:text-base">
            Discover everyday wardrobe essentials made with considered
            materials and designed for comfort.
          </p>
        </section>

        <section className="mx-auto mb-9 max-w-5xl">
          <div className="flex flex-col items-center gap-5">

            <div
              className="flex flex-wrap justify-center gap-2"
              role="group"
              aria-label="Category filters"
            >
              {categoryOptions.map((category) => {
                const isActive = activeCategory === category.value

                return (
                  <button
                    key={category.value}
                    type="button"
                    onClick={() => setActiveCategory(category.value)}
                    aria-pressed={isActive}
                    className={`rounded px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border border-[#344b3a] bg-[#344b3a] text-white'
                        : 'border border-[#c3c8c1] bg-[#fbf9f4] text-[#424843] hover:border-[#54624f] hover:bg-white'
                    }`}
                  >
                    {category.label}
                    <span className="ml-2 text-xs opacity-75">
                      {category.count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <label
                htmlFor="sort-products"
                className="text-sm text-[#626b60]"
              >
                Sort by:
              </label>

              <select
                id="sort-products"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="min-w-[175px] rounded border border-[#c3c8c1] bg-[#fbf9f4] px-3 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>

          </div>
        </section>

        <div className="mb-7 flex flex-col items-center gap-2 border-b border-[#c3c8c1]/70 pb-5 text-center">
          <p className="text-sm font-medium text-[#1e3425]" aria-live="polite">
            {loading
              ? 'Loading products...'
              : `Showing ${filteredProducts.length} ${
                  filteredProducts.length === 1 ? 'product' : 'products'
                }`}
          </p>

          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className="text-xs font-semibold text-[#54624f] underline underline-offset-4 hover:text-[#1e3425]"
            >
              Clear filter
            </button>
          )}
        </div>

        {cartMessage && (
          <div
            className="mx-auto mb-6 max-w-2xl border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-center text-sm text-[#93000a]"
            role="alert"
          >
            {cartMessage}
          </div>
        )}

        {error && (
          <div
            className="mx-auto max-w-2xl border border-[#e7b6b2] bg-[#fff7f6] p-5 text-center text-sm text-[#93000a]"
            role="alert"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="border border-[#c3c8c1] bg-[#fbf9f4] py-20 text-center">
            <p className="text-sm text-[#737972]">
              Loading the TerraWear collection...
            </p>
          </div>
        ) : !error && filteredProducts.length === 0 ? (
          <div className="border border-[#c3c8c1] bg-[#fbf9f4] px-5 py-20 text-center">
            <h2 className="text-lg font-semibold text-[#1e3425]">
              No products found
            </h2>
            <p className="mt-2 text-sm text-[#737972]">
              There are currently no products in this category.
            </p>
          </div>
        ) : !error ? (
          <section
            aria-label="Product catalog"
            className="flex flex-wrap justify-center gap-x-6 gap-y-10"
          >
            {filteredProducts.map((product) => {
              const isAdded = addedProduct === product.id
              const isOutOfStock = Number(product.stock) < 1

              return (
                <article
                  key={product.id}
                  className="group flex w-full max-w-[280px] flex-col overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] transition-colors duration-200 hover:border-[#879483]"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-[#efeee9]">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.alt}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-[#737972]">
                        Image unavailable
                      </div>
                    )}

                    {isOutOfStock && (
                      <span className="absolute left-3 top-3 rounded bg-[#fbf9f4] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#737972]">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div>
                      <span className="mb-2 inline-block rounded border border-[#c3c8c1] bg-[#f5f4ee] px-2.5 py-1 text-[10px] font-medium text-[#54624f]">
                        {product.material || product.category}
                      </span>

                      <h2 className="text-base font-semibold leading-snug text-[#1e3425]">
                        {product.name}
                      </h2>

                      <p className="mt-2 text-base font-medium text-[#344b3a]">
                        {formatPeso(product.price)}
                      </p>

                      <p
                        className={`mt-2 text-xs ${
                          isOutOfStock
                            ? 'text-[#ba1a1a]'
                            : product.stock <= 5
                              ? 'text-[#956400]'
                              : 'text-[#737972]'
                        }`}
                      >
                        {isOutOfStock
                          ? 'Currently unavailable'
                          : `${product.stock} ${
                              product.stock === 1 ? 'unit' : 'units'
                            } available`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      disabled={isOutOfStock || isCartLoading}
                      className={`flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-[#e9e8e3] disabled:text-[#737972] ${
                        isAdded
                          ? 'bg-[#54624f] text-white'
                          : 'bg-[#344b3a] text-white hover:bg-[#1e3425]'
                      }`}
                    >
                      <ShoppingBag size={16} />

                      {isOutOfStock
                        ? 'Unavailable'
                        : isCartLoading
                          ? 'Loading Cart...'
                          : isCartSaving
                            ? 'Saving...'
                            : isAdded
                              ? 'Added to Cart'
                              : 'Add to Cart'}
                    </button>
                  </div>
                </article>
              )
            })}
          </section>
        ) : null}

      </main>
    </div>
  )
}

export default Shop
