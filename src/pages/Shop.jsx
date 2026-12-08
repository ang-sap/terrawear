import { useEffect, useMemo, useState } from 'react'
import { useCart } from '../context/CartContext'
import { apiRequest } from '../services/api'

const categories = [
  { label: 'Tops', value: 'tops' },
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
  const [addedProduct, setAddedProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cartMessage, setCartMessage] = useState('')
  const { addToCart, syncProducts, isCartLoading, isCartSaving } = useCart()

  useEffect(() => {
    let isMounted = true

    const loadProducts = async () => {
      try {
        const response = await apiRequest('/api/products', { auth: false })
        const normalizedProducts = response.data.map((product) => ({
          ...product,
          id: String(product._id),
          alt: product.alt || product.name,
          priceLabel: formatPeso(product.price),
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
      { label: `All Items (${products.length})`, value: 'all' },
      ...categories.map((category) => ({
        ...category,
        label: `${category.label} (${products.filter((product) => product.category === category.value).length})`,
      })),
    ],
    [products]
  )

  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((product) => product.category === activeCategory)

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
    <div className="w-full bg-[#f5f4ee]">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-6">
        <section className="mb-6 max-w-2xl">
          <h1 className="mb-2 text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
            Sustainable Essentials for Mindful Living
          </h1>

          <p className="text-base leading-relaxed text-[#424843] sm:text-lg">
            Consciously crafted garments made from certified organic cotton,
            recycled wool, hemp linen, and bamboo fibers. Designed with care
            for everyday comfort.
          </p>
        </section>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          {categoryOptions.map((category) => {
            const isActive = activeCategory === category.value

            return (
              <button
                key={category.value}
                type="button"
                onClick={() => setActiveCategory(category.value)}
                className={`inline-flex items-center rounded px-4 py-2 text-sm font-medium shadow-sm transition-colors ${
                  isActive
                    ? 'bg-[#344b3a] text-white'
                    : 'bg-white text-[#1b1c19] hover:bg-[#e9e8e3]'
                }`}
              >
                {category.label}
              </button>
            )
          })}
        </div>

        {cartMessage && (
          <p className="mb-4 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]" role="alert">
            {cartMessage}
          </p>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-[#e7b6b2] bg-[#fff7f6] p-4 text-sm text-[#93000a]" role="alert">
            {error}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ml-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-lg border border-[#c3c8c1] bg-white py-16 text-center text-sm text-[#737972]">
            Loading TerraWear collection...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-lg border border-[#c3c8c1] bg-white py-16 text-center">
            <span className="material-symbols-outlined mb-2 text-4xl text-[#737972]">
              inventory_2
            </span>
            <p className="text-lg font-semibold text-[#1e3425]">
              No products found
            </p>
            <p className="mt-1 text-sm text-[#424843]">
              There are currently no products in this category.
            </p>
          </div>
        ) : (
          <section
            aria-label="Product catalog"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4"
          >
            {filteredProducts.map((product) => {
              const isAdded = addedProduct === product.id
              const isOutOfStock = product.stock < 1

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="aspect-square w-full overflow-hidden bg-[#efeee9]">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.alt}
                        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#737972]">
                        <span className="material-symbols-outlined text-5xl">image</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex flex-col">
                      <span className="mb-1 text-xs font-medium uppercase tracking-wider text-[#54624f]">
                        {product.material || product.category}
                      </span>

                      <h2 className="mb-2 text-lg font-semibold leading-snug text-[#1e3425]">
                        {product.name}
                      </h2>

                      {product.description && (
                        <p className="mb-3 line-clamp-2 text-sm leading-5 text-[#737972]">
                          {product.description}
                        </p>
                      )}

                      <div className="text-base font-medium text-[#1b1c19]">
                        {formatPeso(product.price)}
                      </div>

                      <p className={`mt-2 text-xs font-medium ${isOutOfStock ? 'text-[#ba1a1a]' : product.stock <= 5 ? 'text-[#956400]' : 'text-[#54624f]'}`}>
                        {isOutOfStock
                          ? 'Out of stock'
                          : `${product.stock} ${product.stock === 1 ? 'unit' : 'units'} available`}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-[#c3c8c1]/40 pt-2">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={isOutOfStock || isCartLoading}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:bg-[#a5aaa2] ${
                          isAdded
                            ? 'bg-[#54624f]'
                            : 'bg-[#344b3a] hover:bg-[#1e3425]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {isOutOfStock ? 'block' : isCartLoading ? 'hourglass_top' : isCartSaving ? 'sync' : isAdded ? 'check' : 'shopping_bag'}
                        </span>
                        <span>{isOutOfStock ? 'Unavailable' : isCartLoading ? 'Loading Cart...' : isCartSaving ? 'Saving...' : isAdded ? 'Added' : 'Add to Cart'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        )}

        <section className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg bg-[#e9e8e3]/60 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-[#1e3425]">
              eco
            </span>
            <div>
              <h3 className="text-base font-semibold text-[#1e3425]">
                Honest Materials &amp; Fair Sourcing
              </h3>
              <p className="text-sm text-[#424843]">
                Every fiber is spun without toxic chemicals, pesticides, or
                petroleum-based synthetics.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#424843]">
            <span className="inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-[#1e3425]">verified</span>
              Carbon-Offset Delivery
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-[#1e3425]">recycling</span>
              Circular Lifecycles
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Shop
