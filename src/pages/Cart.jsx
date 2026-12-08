
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowLeft,
  Leaf,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react'
import { useCart } from '../context/CartContext'

const formatPeso = (amount) =>
  `₱${Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function Cart() {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    isCartLoading,
    isCartSaving,
    cartError,
    updateQuantity,
    removeFromCart,
  } = useCart()

  const [stockMessage, setStockMessage] = useState('')
  const [removingProduct, setRemovingProduct] = useState(null)

  const isCartEmpty = cartItems.length === 0

  const handleQuantityChange = async (productId, quantity) => {
    const result = await updateQuantity(productId, quantity)

    setStockMessage(result.success ? '' : result.message)
  }

  const handleRemove = async (productId) => {
    setRemovingProduct(productId)

    const result = await removeFromCart(productId)

    setStockMessage(result.success ? '' : result.message)
    setRemovingProduct(null)
  }

  return (
    <div className="min-h-full bg-[#f5f4ee] font-sans text-[#1b1c19]">
      <main className="mx-auto w-full max-w-[1280px] px-5 py-10 sm:px-8 sm:py-14">

        <section className="mb-9 border-b border-[#c3c8c1] pb-6">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#54624f]">
            Your Selection
          </p>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
                Your Shopping Bag
              </h1>

              <p className="mt-3 text-sm text-[#626b60]">
                {isCartLoading && cartCount === 0
                  ? 'Loading your shopping bag...'
                  : `${cartCount} ${cartCount === 1 ? 'item' : 'items'} in your bag`}
              </p>
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#344b3a] transition-colors hover:text-[#1e3425]"
            >
              <ArrowLeft size={16} />
              Continue Shopping
            </Link>
          </div>
        </section>

        {(cartError || stockMessage) && (
          <div
            className="mb-6 border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
            role="alert"
          >
            {stockMessage || cartError}
          </div>
        )}

        {isCartLoading && isCartEmpty ? (
          <div className="border border-[#c3c8c1] bg-[#fbf9f4] py-20 text-center">
            <p className="text-sm text-[#737972]">
              Loading your saved shopping bag...
            </p>
          </div>
        ) : isCartEmpty ? (
          <section className="border border-[#c3c8c1] bg-[#fbf9f4] px-5 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e9e8e3]">
              <ShoppingBag size={27} className="text-[#54624f]" />
            </div>

            <h2 className="mt-6 text-xl font-semibold text-[#1e3425]">
              Your shopping bag is empty.
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#737972]">
              Looks like you haven't added anything yet. Explore our collection
              and find your next everyday essential.
            </p>

            <Link
              to="/shop"
              className="mt-7 inline-flex items-center gap-2 bg-[#344b3a] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
            >
              Explore Collection
              <ArrowRight size={16} />
            </Link>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">

            <section className="lg:col-span-8">
              <div className="mb-4 hidden grid-cols-12 border-b border-[#c3c8c1] px-4 pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#737972] sm:grid">
                <div className="col-span-6">Product</div>
                <div className="col-span-2 text-center">Price</div>
                <div className="col-span-2 text-center">Quantity</div>
                <div className="col-span-2 text-right">Subtotal</div>
              </div>

              <div className="flex flex-col gap-4">
                {cartItems.map((item) => {
                  const lineSubtotal = item.price * item.quantity
                  const isAtStockLimit =
                    item.quantity >= item.stock

                  const isRemoving =
                    removingProduct === item.id

                  return (
                    <article
                      key={item.id}
                      className="border border-[#c3c8c1] bg-[#fbf9f4] p-4 sm:p-5"
                    >
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">

                        <div className="flex min-w-0 gap-4 sm:col-span-6">
                          <div className="h-28 w-24 shrink-0 overflow-hidden border border-[#c3c8c1]/70 bg-[#efeee9] sm:h-32 sm:w-28">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.alt || item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-[#737972]">
                                No image
                              </div>
                            )}
                          </div>

                          <div className="flex min-w-0 flex-col justify-center">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#54624f]">
                              {item.material || item.category}
                            </p>

                            <h2 className="mt-2 text-sm font-semibold leading-5 text-[#1e3425] sm:text-base">
                              {item.name}
                            </h2>

                            {item.sku && (
                              <p className="mt-1 text-xs text-[#737972]">
                                SKU: {item.sku}
                              </p>
                            )}

                            <p className="mt-2 text-xs text-[#737972]">
                              {item.stock} available
                            </p>

                            <button
                              type="button"
                              onClick={() => handleRemove(item.id)}
                              disabled={isRemoving}
                              aria-label={`Remove ${item.name} from cart`}
                              className="mt-3 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#737972] transition-colors hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2 size={14} />
                              {isRemoving ? 'Removing...' : 'Remove'}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#c3c8c1]/60 pt-3 sm:col-span-2 sm:flex-col sm:justify-center sm:border-0 sm:pt-0">
                          <span className="text-xs text-[#737972] sm:hidden">
                            Unit Price
                          </span>

                          <span className="text-sm font-medium text-[#1b1c19]">
                            {formatPeso(item.price)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between sm:col-span-2 sm:justify-center">
                          <span className="text-xs text-[#737972] sm:hidden">
                            Quantity
                          </span>

                          <div className="inline-flex items-center border border-[#c3c8c1] bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              disabled={item.quantity <= 1}
                              onClick={() =>
                                handleQuantityChange(
                                  item.id,
                                  item.quantity - 1
                                )
                              }
                              className="flex h-9 w-9 items-center justify-center text-[#344b3a] transition-colors hover:bg-[#e9e8e3] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus size={14} />
                            </button>

                            <span
                              className="w-9 text-center text-sm font-semibold text-[#1e3425]"
                              aria-live="polite"
                            >
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              disabled={isAtStockLimit}
                              onClick={() =>
                                handleQuantityChange(
                                  item.id,
                                  item.quantity + 1
                                )
                              }
                              className="flex h-9 w-9 items-center justify-center text-[#344b3a] transition-colors hover:bg-[#e9e8e3] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#c3c8c1]/60 pt-3 sm:col-span-2 sm:flex-col sm:items-end sm:justify-center sm:border-0 sm:pt-0">
                          <span className="text-xs text-[#737972] sm:hidden">
                            Subtotal
                          </span>

                          <span className="text-sm font-semibold text-[#1e3425]">
                            {formatPeso(lineSubtotal)}
                          </span>
                        </div>

                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="mt-6 flex items-start gap-3 border border-[#c3c8c1] bg-[#e9e8e3] p-4">
                <Leaf
                  size={22}
                  strokeWidth={1.6}
                  className="mt-0.5 shrink-0 text-[#344b3a]"
                />

                <div>
                  <h3 className="text-sm font-semibold text-[#1e3425]">
                    Thoughtful Choices
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-[#626b60]">
                    Thank you for choosing TerraWear. Every purchase supports
                    a more mindful approach to everyday clothing.
                  </p>
                </div>
              </div>
            </section>

            <aside className="lg:sticky lg:top-24 lg:col-span-4">
              <div className="border border-[#c3c8c1] bg-[#fbf9f4] p-5 sm:p-6">
                <h2 className="border-b border-[#c3c8c1] pb-4 text-lg font-semibold text-[#1e3425]">
                  Order Summary
                </h2>

                <div className="flex flex-col gap-4 py-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#626b60]">
                      Items ({cartCount})
                    </span>

                    <span className="font-medium text-[#1b1c19]">
                      {formatPeso(cartSubtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[#626b60]">
                      <Truck size={16} />
                      Shipping
                    </span>

                    <span className="font-medium text-[#54624f]">
                      Free
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#c3c8c1] pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-[#1e3425]">
                      Order Total
                    </span>

                    <span className="text-xl font-semibold text-[#1e3425]">
                      {formatPeso(cartSubtotal)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#737972]">
                    Taxes included where applicable.
                  </p>
                </div>

                {isCartLoading || isCartSaving ? (
                  <button
                    type="button"
                    disabled
                    className="mt-6 flex w-full items-center justify-center gap-2 bg-[#344b3a] px-4 py-3.5 text-sm font-semibold text-white opacity-60"
                  >
                    {isCartLoading ? 'Loading Cart...' : 'Saving Cart...'}
                  </button>
                ) : (
                  <Link
                    to="/checkout"
                    className="mt-6 flex w-full items-center justify-center gap-2 bg-[#344b3a] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e3425]"
                  >
                    Continue to Checkout
                    <ArrowRight size={17} />
                  </Link>
                )}

                <Link
                  to="/shop"
                  className="mt-4 flex items-center justify-center gap-2 py-2 text-sm font-medium text-[#54624f] transition-colors hover:text-[#1e3425]"
                >
                  <ArrowLeft size={15} />
                  Continue Shopping
                </Link>
              </div>
            </aside>

          </div>
        )}
      </main>
    </div>
  )
}

export default Cart
