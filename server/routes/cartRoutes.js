const express = require('express')
const mongoose = require('mongoose')
const Cart = require('../models/Cart')
const Product = require('../models/Product')
const { authenticateToken } = require('../middleware/authMiddleware')

const router = express.Router()
const productFields = 'name sku category material description price image alt stock'

function serializeCartItems(items) {
  return items
    .filter((item) => item.product)
    .map((item) => {
      const product = item.product.toObject
        ? item.product.toObject()
        : item.product

      return {
        ...product,
        id: String(product._id),
        quantity: Number(item.quantity),
        stock: Number(product.stock || 0),
      }
    })
}

function sendCart(res, items, message = 'Cart retrieved successfully.') {
  const count = items.reduce((total, item) => total + item.quantity, 0)
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  return res.status(200).json({
    success: true,
    message,
    data: {
      items,
      count,
      subtotal,
    },
  })
}

router.get('/', authenticateToken, async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.userId }).populate(
      'items.product',
      productFields
    )

    if (!cart) {
      return sendCart(res, [])
    }

    const cleanedItems = []
    let needsSave = false

    for (const item of cart.items) {
      if (!item.product || Number(item.product.stock) < 1) {
        needsSave = true
        continue
      }

      const quantity = Math.min(Number(item.quantity), Number(item.product.stock))

      if (quantity !== item.quantity) {
        needsSave = true
      }

      cleanedItems.push({
        product: item.product,
        quantity,
      })
    }

    if (needsSave) {
      cart.items = cleanedItems.map((item) => ({
        product: item.product._id,
        quantity: item.quantity,
      }))
      await cart.save()
    }

    return sendCart(res, serializeCartItems(cleanedItems))
  } catch (error) {
    console.error('Retrieve cart error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve your saved cart.',
    })
  }
})

router.put('/', authenticateToken, async (req, res) => {
  try {
    if (!Array.isArray(req.body.items)) {
      return res.status(400).json({
        success: false,
        message: 'A valid cart items array is required.',
      })
    }

    const quantities = new Map()

    for (const item of req.body.items) {
      if (
        !item ||
        !mongoose.isValidObjectId(item.productId) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1
      ) {
        return res.status(400).json({
          success: false,
          message: 'Your cart contains an invalid product or quantity.',
        })
      }

      const productId = String(item.productId)
      quantities.set(
        productId,
        (quantities.get(productId) || 0) + Number(item.quantity)
      )
    }

    const productIds = [...quantities.keys()]
    const products = productIds.length
      ? await Product.find({ _id: { $in: productIds } }).select(productFields)
      : []
    const productMap = new Map(
      products.map((product) => [String(product._id), product])
    )
    const savedItems = []

    for (const [productId, quantity] of quantities.entries()) {
      const product = productMap.get(productId)

      if (!product) {
        return res.status(409).json({
          success: false,
          message: 'A product in your cart is no longer available. Please refresh your cart.',
        })
      }

      if (product.stock < quantity) {
        return res.status(409).json({
          success: false,
          message: `Only ${product.stock} unit(s) of ${product.name} are currently available.`,
        })
      }

      savedItems.push({
        product: product._id,
        quantity,
      })
    }

    let cart = await Cart.findOneAndUpdate(
      { user: req.userId },
      { $set: { items: savedItems } },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    )

    cart = await cart.populate('items.product', productFields)

    return sendCart(
      res,
      serializeCartItems(cart.items),
      'Your cart has been saved.'
    )
  } catch (error) {
    console.error('Save cart error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Unable to save your cart.',
    })
  }
})

router.delete('/', authenticateToken, async (req, res) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.userId },
      { $set: { items: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return sendCart(res, [], 'Your cart has been cleared.')
  } catch (error) {
    console.error('Clear cart error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Unable to clear your saved cart.',
    })
  }
})

module.exports = router
