
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Leaf,
  Recycle,
  Shirt,
  PackageCheck,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { apiRequest } from '../services/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import heroImage from '../assets/hero.png'

const categories = [
  { label: 'Tops & Shirts', description: 'Everyday essentials' },
  { label: 'Bottoms & Sets', description: 'Easy everyday styling' },
  { label: 'Knitwear', description: 'Comfortable layers' },
  { label: 'Outerwear', description: 'Finish your look' },
]

const pillars = [
  {
    icon: Leaf,
    title: 'Thoughtful Materials',
    description:
      'We feature materials such as organic cotton, recycled wool, hemp linen, and bamboo fiber across our collection.',
  },
  {
    icon: PackageCheck,
    title: 'Everyday Essentials',
    description:
      'We focus on versatile clothing that can fit naturally into your everyday wardrobe and personal style.',
  },
  {
    icon: Recycle,
    title: 'Mindful Consumption',
    description:
      'We encourage intentional shopping, proper garment care, and making the most out of the clothes we already own.',
  },
]

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function Home() {
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [cartMessage, setCartMessage] = useState('')
  const [addedProduct, setAddedProduct] = useState(null)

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

        const normalizedProducts = (response.data || []).map((product) => ({
          ...product,
          id: String(product._id || product.id),
          alt: product.alt || product.name,
        }))

        if (isMounted) {
          setProducts(normalizedProducts)
          syncProducts(normalizedProducts)
          setError('')
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message || 'Unable to load featured products.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadProducts()

    return () => {
      isMounted = false
    }
  }, [syncProducts])

  const featuredProducts = products.slice(0, 4)
  const heroProducts = products.slice(0, 2)

  const handleAddToCart = async (product) => {
    setCartMessage('')

    const result = await addToCart(product)

    if (!result.success) {
      setCartMessage(result.message)
      return
    }

    setAddedProduct(product.id)

    window.setTimeout(() => {
      setAddedProduct((current) =>
        current === product.id ? null : current
      )
    }, 1500)
  }

  return (
    <>
      <Header />

      <main className="w-full bg-[#fbf9f4] text-[#1b1c19]">
        <section className="w-full bg-[#f5f4ee]">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8 md:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-6 lg:col-span-6">
                <div className="inline-block rounded-full border border-[#c3c8c1] bg-white px-3 py-1">
                  <span className="text-xs font-medium tracking-wide text-[#54624f]">
                    THOUGHTFUL EVERYDAY ESSENTIALS
                  </span>
                </div>

                <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-[#1b1c19] sm:text-5xl lg:text-[54px]">
                  Mindfully Crafted Sustainable Essentials
                </h1>

                <p className="max-w-xl text-base leading-8 text-[#424843] sm:text-lg">
                  Thoughtfully selected materials and versatile clothing
                  designed for everyday comfort, effortless styling, and
                  lasting wear.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to="/shop"
                    className="inline-flex items-center justify-center gap-2 rounded border border-[#344b3a] bg-[#344b3a] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1e3425]"
                  >
                    Shop Collection
                    <ArrowRight size={17} />
                  </Link>

                  <Link
                    to="/about"
                    className="inline-flex items-center justify-center gap-2 rounded border border-[#c3c8c1] bg-white px-6 py-3 text-sm font-medium text-[#1e3425] transition-colors hover:border-[#54624f] hover:bg-[#efeee9]"
                  >
                    Our Story
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 items-start gap-4 sm:gap-6 lg:col-span-6">
                <div className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-white p-3 transition-colors hover:border-[#54624f]">
                  <div className="aspect-square w-full overflow-hidden rounded bg-[#efeee9]">
                    <img
                      src={heroProducts[0]?.image || heroImage}
                      alt={
                        heroProducts[0]?.alt ||
                        heroProducts[0]?.name ||
                        'TerraWear clothing collection'
                      }
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>

                  <div className="px-1 pb-1 pt-3">
                    <p className="text-xs font-medium text-[#54624f]">
                      {heroProducts[0]?.material || 'Everyday Collection'}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#1b1c19]">
                      {heroProducts[0]?.name || 'Thoughtful Essentials'}
                    </p>
                  </div>
                </div>

                <div className="mt-8 overflow-hidden rounded-lg border border-[#c3c8c1] bg-white p-3 transition-colors hover:border-[#54624f]">
                  <div className="aspect-square w-full overflow-hidden rounded bg-[#efeee9]">
                    <img
                      src={heroProducts[1]?.image || heroImage}
                      alt={
                        heroProducts[1]?.alt ||
                        heroProducts[1]?.name ||
                        'TerraWear everyday apparel'
                      }
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>

                  <div className="px-1 pb-1 pt-3">
                    <p className="text-xs font-medium text-[#54624f]">
                      {heroProducts[1]?.material || 'Daily Wear'}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#1b1c19]">
                      {heroProducts[1]?.name || 'Made for Everyday'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 md:py-16">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.label}
                to="/shop"
                className="group flex items-center justify-between gap-3 rounded-lg border border-[#c3c8c1] bg-white p-5 transition-colors hover:border-[#54624f] hover:bg-[#f5f4ee] sm:p-6"
              >
                <div>
                  <p className="text-xs font-medium text-[#737972]">
                    Category
                  </p>

                  <h2 className="mt-1 text-base font-semibold text-[#1b1c19]">
                    {category.label}
                  </h2>

                  <p className="mt-1 text-xs text-[#54624f]">
                    {category.description}
                  </p>
                </div>

                <ArrowRight
                  size={19}
                  className="shrink-0 text-[#54624f] transition-transform group-hover:translate-x-1 group-hover:text-[#1e3425]"
                />
              </Link>
            ))}
          </div>
        </section>

        <section
          className="mx-auto max-w-[1280px] scroll-mt-24 px-5 py-10 sm:px-8 md:py-12"
          id="shop"
        >
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-[#c3c8c1] pb-4">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#54624f]">
                The Collection
              </p>

              <h2 className="text-2xl font-semibold tracking-tight text-[#1b1c19] sm:text-3xl">
                Featured Essentials
              </h2>
            </div>

            <Link
              to="/shop"
              className="shrink-0 text-sm font-medium text-[#1e3425] transition-colors hover:text-[#54624f] hover:underline"
            >
              View All
              <span className="ml-1">→</span>
            </Link>
          </div>

          {cartMessage && (
            <p
              className="mb-5 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
              role="alert"
            >
              {cartMessage}
            </p>
          )}

          {error && (
            <div
              className="mb-5 rounded-lg border border-[#e7b6b2] bg-[#fff7f6] p-4 text-sm text-[#93000a]"
              role="alert"
            >
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="rounded-lg border border-[#c3c8c1] bg-white py-16 text-center text-sm text-[#737972]">
              Loading featured essentials...
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="rounded-lg border border-[#c3c8c1] bg-white py-16 text-center">
              <p className="text-lg font-semibold text-[#1e3425]">
                No featured products available
              </p>

              <p className="mt-1 text-sm text-[#737972]">
                Please check the shop for available products.
              </p>

              <Link
                to="/shop"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#344b3a] hover:underline"
              >
                Visit Shop
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => {
                const isAdded = addedProduct === product.id
                const isOutOfStock = Number(product.stock) < 1

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-lg border border-[#c3c8c1] bg-white transition-colors hover:border-[#54624f]"
                  >
                    <div>
                      <div className="aspect-square w-full overflow-hidden bg-[#efeee9]">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.alt}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[#737972]">
                            <Shirt size={42} strokeWidth={1.2} />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 p-4">
                        <span className="inline-block max-w-full rounded border border-[#c3c8c1] bg-[#f5f4ee] px-2 py-1 text-xs text-[#54624f]">
                          {product.material || product.category}
                        </span>

                        <h3 className="min-h-[48px] text-base font-semibold leading-snug text-[#1b1c19]">
                          {product.name}
                        </h3>

                        <p className="text-base font-medium text-[#1e3425]">
                          {formatPeso(product.price)}
                        </p>

                        <p
                          className={`text-xs font-medium ${
                            isOutOfStock
                              ? 'text-[#ba1a1a]'
                              : product.stock <= 5
                                ? 'text-[#956400]'
                                : 'text-[#54624f]'
                          }`}
                        >
                          {isOutOfStock
                            ? 'Out of stock'
                            : `${product.stock} ${
                                product.stock === 1 ? 'unit' : 'units'
                              } available`}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={isOutOfStock || isCartLoading}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded border border-[#344b3a] px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:border-[#a5aaa2] disabled:bg-[#a5aaa2] ${
                          isAdded
                            ? 'bg-[#54624f]'
                            : 'bg-[#344b3a] hover:bg-[#1e3425]'
                        }`}
                      >
                        <span>
                          {isOutOfStock
                            ? 'Unavailable'
                            : isCartLoading
                              ? 'Loading Cart...'
                              : isCartSaving
                                ? 'Saving...'
                                : isAdded
                                  ? 'Added to Cart'
                                  : 'Add to Cart'}
                        </span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section
          className="mt-12 w-full scroll-mt-24 border-y border-[#c3c8c1] bg-[#f5f4ee]"
          id="about"
        >
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8 md:py-16">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#54624f]">
                What Matters to Us
              </p>

              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1b1c19] sm:text-3xl">
                A More Thoughtful Approach to Everyday Wear
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#424843]">
                We believe clothing should be chosen with care. These are the
                ideas that guide the TerraWear collection and the way we
                think about everyday fashion.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {pillars.map((pillar) => {
                const Icon = pillar.icon

                return (
                  <article
                    key={pillar.title}
                    className="space-y-3 rounded-lg border border-[#c3c8c1] bg-white p-6 transition-colors hover:border-[#54624f]"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded border border-[#c3c8c1] bg-[#f5f4ee]">
                      <Icon size={21} className="text-[#1e3425]" />
                    </div>

                    <h3 className="text-lg font-semibold text-[#1b1c19]">
                      {pillar.title}
                    </h3>

                    <p className="text-sm leading-6 text-[#424843]">
                      {pillar.description}
                    </p>
                  </article>
                )
              })}
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-lg bg-[#344b3a] p-7 text-white sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#d5e4cb]">
                  Discover TerraWear
                </p>

                <h2 className="mt-2 text-xl font-semibold sm:text-2xl">
                  Find Your Everyday Essentials.
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#e4e9e1]">
                  Explore pieces made to fit your everyday style.
                </p>
              </div>

              <Link
                to="/shop"
                className="inline-flex shrink-0 items-center gap-2 rounded bg-[#fbf9f4] px-5 py-3 text-sm font-semibold text-[#1e3425] transition-colors hover:bg-[#d5e4cb]"
              >
                Explore Collection
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}

export default Home
