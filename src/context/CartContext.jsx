import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { apiRequest, getStoredSession } from '../services/api'

const CartContext = createContext(null)
const GUEST_CART_KEY = 'terrawear_guest_cart'

function readGuestCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]')

    if (!Array.isArray(savedCart)) return []

    return savedCart.filter((item) => (
      item &&
      typeof item.id === 'string' &&
      Number.isInteger(Number(item.quantity)) &&
      Number(item.quantity) > 0
    ))
  } catch {
    return []
  }
}

function writeGuestCart(items) {
  try {
    if (items.length === 0) {
      localStorage.removeItem(GUEST_CART_KEY)
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items))
    }
  } catch {
    return false
  }

  return true
}

function toCartPayload(items) {
  return items.map((item) => ({
    productId: item.id,
    quantity: item.quantity,
  }))
}

function mergeCartItems(savedItems, guestItems) {
  const merged = new Map()

  for (const item of savedItems) {
    merged.set(String(item.id), { ...item })
  }

  for (const guestItem of guestItems) {
    const productId = String(guestItem.id)
    const existingItem = merged.get(productId)

    if (!existingItem) {
      const stock = Number(guestItem.stock || 0)
      const quantity = Math.min(Number(guestItem.quantity), stock)

      if (quantity > 0) {
        merged.set(productId, { ...guestItem, quantity, stock })
      }
      continue
    }

    const stock = Number(existingItem.stock || guestItem.stock || 0)
    merged.set(productId, {
      ...existingItem,
      quantity: Math.min(
        Number(existingItem.quantity) + Number(guestItem.quantity),
        stock
      ),
      stock,
    })
  }

  return [...merged.values()].filter((item) => item.quantity > 0)
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(readGuestCart)
  const [isCartLoading, setIsCartLoading] = useState(Boolean(getStoredSession().token))
  const [isCartSaving, setIsCartSaving] = useState(false)
  const [cartError, setCartError] = useState('')
  const cartItemsRef = useRef(cartItems)
  const refreshPromiseRef = useRef(null)
  const savingRef = useRef(false)
  const saveTimerRef = useRef(null)
  const pendingSaveRef = useRef(null)

  const replaceItems = useCallback((items) => {
    cartItemsRef.current = items
    setCartItems(items)
  }, [])

  const flushSaveQueue = useCallback(async () => {
    if (savingRef.current) return

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }

    savingRef.current = true

    try {
      while (pendingSaveRef.current) {
        const itemsToSave = pendingSaveRef.current
        pendingSaveRef.current = null

        try {
          await apiRequest('/api/cart', {
            method: 'PUT',
            body: JSON.stringify({ items: toCartPayload(itemsToSave) }),
          })
          setCartError('')
        } catch (error) {
          setCartError(error.message || 'Unable to save your cart.')
          pendingSaveRef.current = null
          break
        }
      }
    } finally {
      savingRef.current = false
      setIsCartSaving(false)
    }
  }, [])

  const saveItems = useCallback((items) => {
    const session = getStoredSession()

    if (!session.token) {
      writeGuestCart(items)
      replaceItems(items)
      setCartError('')
      return Promise.resolve({ success: true })
    }

    replaceItems(items)
    pendingSaveRef.current = items
    setCartError('')
    setIsCartSaving(true)

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current)
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null
      flushSaveQueue()
    }, 450)

    return Promise.resolve({ success: true })
  }, [flushSaveQueue, replaceItems])

  const refreshCart = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current
    }

    const refreshTask = (async () => {
      const session = getStoredSession()

      if (!session.token) {
        replaceItems(readGuestCart())
        setCartError('')
        setIsCartLoading(false)
        return { success: true }
      }

      setIsCartLoading(true)

      try {
        const response = await apiRequest('/api/cart')
        let savedItems = response.data?.items || []
        const guestItems = readGuestCart()

        if (guestItems.length > 0) {
          const mergedItems = mergeCartItems(savedItems, guestItems)
          const saveResponse = await apiRequest('/api/cart', {
            method: 'PUT',
            body: JSON.stringify({ items: toCartPayload(mergedItems) }),
          })

          savedItems = saveResponse.data?.items || []
          localStorage.removeItem(GUEST_CART_KEY)
        }

        replaceItems(savedItems)
        setCartError('')
        return { success: true }
      } catch (error) {
        setCartError(error.message || 'Unable to load your saved cart.')
        replaceItems(readGuestCart())
        return {
          success: false,
          message: error.message || 'Unable to load your saved cart.',
        }
      } finally {
        setIsCartLoading(false)
      }
    })()

    refreshPromiseRef.current = refreshTask

    try {
      return await refreshTask
    } finally {
      refreshPromiseRef.current = null
    }
  }, [replaceItems])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    refreshCart()

    const handleUserUpdate = () => refreshCart()
    const handleStorageChange = (event) => {
      if (event.key === 'token' || event.key === 'user') {
        refreshCart()
      }
    }

    window.addEventListener('terrawear-user-updated', handleUserUpdate)
    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('terrawear-user-updated', handleUserUpdate)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [refreshCart])

  const addToCart = useCallback(async (product) => {
    const productId = String(product.id || product._id || '')
    const stock = Number(product.stock || 0)

    if (!productId || stock < 1) {
      return {
        success: false,
        message: 'This product is currently out of stock.',
      }
    }

    const currentItems = cartItemsRef.current
    const existingItem = currentItems.find((item) => item.id === productId)

    if (existingItem && existingItem.quantity >= stock) {
      return {
        success: false,
        message: `Only ${stock} unit(s) are available for this product.`,
      }
    }

    const nextItems = existingItem
      ? currentItems.map((item) => (
        item.id === productId
          ? { ...item, ...product, id: productId, quantity: item.quantity + 1, stock }
          : item
      ))
      : [
        ...currentItems,
        { ...product, id: productId, quantity: 1, stock },
      ]

    return saveItems(nextItems)
  }, [saveItems])

  const updateQuantity = useCallback(async (productId, quantity) => {
    const normalizedId = String(productId)
    const newQuantity = Math.floor(Number(quantity))
    const currentItems = cartItemsRef.current
    const item = currentItems.find((cartItem) => cartItem.id === normalizedId)

    if (!item || !Number.isFinite(newQuantity) || newQuantity < 1) {
      return { success: false, message: 'Please select a valid quantity.' }
    }

    if (newQuantity > item.stock) {
      return {
        success: false,
        message: `Only ${item.stock} unit(s) of ${item.name} are available.`,
      }
    }

    const nextItems = currentItems.map((cartItem) => (
      cartItem.id === normalizedId
        ? { ...cartItem, quantity: newQuantity }
        : cartItem
    ))

    return saveItems(nextItems)
  }, [saveItems])

  const syncProducts = useCallback((products) => {
    const productMap = new Map(
      products.map((product) => [String(product.id || product._id), product])
    )

    const currentItems = cartItemsRef.current
    const nextItems = currentItems
      .filter((item) => productMap.has(item.id))
      .map((item) => {
        const latest = productMap.get(item.id)
        return {
          ...item,
          ...latest,
          id: item.id,
          quantity: Math.min(item.quantity, Number(latest.stock || 0)),
        }
      })
      .filter((item) => item.quantity > 0)

    const quantityOrItemSetChanged = (
      nextItems.length !== currentItems.length ||
      nextItems.some((item, index) => item.quantity !== currentItems[index]?.quantity || item.id !== currentItems[index]?.id)
    )

    replaceItems(nextItems)

    if (!getStoredSession().token) {
      writeGuestCart(nextItems)
    } else if (!isCartLoading && quantityOrItemSetChanged && !savingRef.current) {
      saveItems(nextItems)
    }
  }, [replaceItems, isCartLoading, saveItems])

  const removeFromCart = useCallback(async (productId) => {
    const normalizedId = String(productId)
    const nextItems = cartItemsRef.current.filter(
      (item) => item.id !== normalizedId
    )

    return saveItems(nextItems)
  }, [saveItems])

  const clearCart = useCallback(({ persist = true } = {}) => {
    replaceItems([])
    setCartError('')

    const session = getStoredSession()

    if (!session.token) {
      localStorage.removeItem(GUEST_CART_KEY)
      return
    }

    if (persist) {
      pendingSaveRef.current = []
      setIsCartSaving(true)

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
      }

      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null
        flushSaveQueue()
      }, 100)
    } else {
      pendingSaveRef.current = null
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
    }
  }, [flushSaveQueue, replaceItems])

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
    isCartLoading,
    isCartSaving,
    cartError,
    addToCart,
    updateQuantity,
    syncProducts,
    removeFromCart,
    clearCart,
    refreshCart,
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
