import { createContext, useCallback, useContext, useState } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([])

  const addToCart = (product) => {
    const productId = String(product.id || product._id || '')
    const stock = Number(product.stock || 0)

    if (!productId || stock < 1) {
      return {
        success: false,
        message: 'This product is currently out of stock.',
      }
    }

    const existingItem = cartItems.find((item) => item.id === productId)

    if (existingItem && existingItem.quantity >= stock) {
      return {
        success: false,
        message: `Only ${stock} unit(s) are available for this product.`,
      }
    }

    if (existingItem) {
      setCartItems((currentItems) =>
        currentItems.map((item) =>
          item.id === productId
            ? { ...item, quantity: Math.min(item.quantity + 1, stock), stock }
            : item
        )
      )
    } else {
      setCartItems((currentItems) => [
        ...currentItems,
        { ...product, id: productId, quantity: 1, stock },
      ])
    }

    return { success: true }
  }

  const updateQuantity = (productId, quantity) => {
    const newQuantity = Math.floor(Number(quantity))
    const item = cartItems.find((cartItem) => cartItem.id === String(productId))

    if (!item || !Number.isFinite(newQuantity) || newQuantity < 1) {
      return { success: false, message: 'Please select a valid quantity.' }
    }

    if (newQuantity > item.stock) {
      return {
        success: false,
        message: `Only ${item.stock} unit(s) of ${item.name} are available.`,
      }
    }

    setCartItems((currentItems) =>
      currentItems.map((cartItem) =>
        cartItem.id === String(productId)
          ? { ...cartItem, quantity: newQuantity }
          : cartItem
      )
    )

    return { success: true }
  }

  const syncProducts = useCallback((products) => {
    const productMap = new Map(
      products.map((product) => [String(product.id || product._id), product])
    )

    setCartItems((currentItems) =>
      currentItems
        .filter((item) => productMap.has(item.id))
        .map((item) => {
          const latest = productMap.get(item.id)
          return {
            ...item,
            ...latest,
            id: item.id,
            quantity: Math.min(item.quantity, latest.stock),
          }
        })
        .filter((item) => item.quantity > 0)
    )
  }, [])

  const removeFromCart = (productId) => {
    setCartItems((currentItems) =>
      currentItems.filter((item) => item.id !== String(productId))
    )
  }

  const clearCart = () => setCartItems([])

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const cartSubtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  const value = {
    cartItems,
    cartCount,
    cartSubtotal,
    addToCart,
    updateQuantity,
    syncProducts,
    removeFromCart,
    clearCart,
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart must be used inside CartProvider')
  }

  return context
}
