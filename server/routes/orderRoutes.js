
const express = require('express')
const mongoose = require('mongoose')
const { randomBytes } = require('crypto')
const Product = require('../models/Product')
const Order = require('../models/Order')
const User = require('../models/User')
const Cart = require('../models/Cart')
const { authenticateToken } = require('../middleware/authMiddleware')

const router = express.Router()

router.get('/mine', authenticateToken, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.userId,
    })
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    })
  } catch (error) {
    console.error('Customer orders error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve your orders.',
    })
  }
})


const validPaymentMethods = [
  'cash_on_delivery',
  'gcash',
  'maya',
  'bank_transfer',
]

router.post('/', authenticateToken, async (req, res) => {
  const {
    customer,
    deliveryAddress,
    deliveryMethod,
    paymentMethod,
  } = req.body

  if (
    !customer ||
    typeof customer.fullName !== 'string' ||
    typeof customer.email !== 'string' ||
    typeof customer.phone !== 'string' ||
    !customer.fullName.trim() ||
    !customer.email.trim() ||
    !customer.phone.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: 'Please provide complete customer information.',
    })
  }

  if (
    !deliveryAddress ||
    typeof deliveryAddress.streetAddress !== 'string' ||
    typeof deliveryAddress.city !== 'string' ||
    typeof deliveryAddress.state !== 'string' ||
    typeof deliveryAddress.postalCode !== 'string' ||
    !deliveryAddress.streetAddress.trim() ||
    !deliveryAddress.city.trim() ||
    !deliveryAddress.state.trim() ||
    !deliveryAddress.postalCode.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a complete delivery address.',
    })
  }

  if (!['standard', 'express'].includes(deliveryMethod)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid delivery method.',
    })
  }

  if (!validPaymentMethods.includes(paymentMethod)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid payment method.',
    })
  }

  await Order.init()

  const session = await mongoose.startSession()
  let createdOrder
  let remainingStock = []

  try {
    await session.withTransaction(async () => {
      const savedCart = await Cart.findOne({
        user: req.userId,
      }).session(session)

      if (!savedCart || savedCart.items.length === 0) {
        const error = new Error(
          'Your saved cart is empty. Please add products before checking out.'
        )
        error.status = 400
        throw error
      }

      const quantities = new Map()

      for (const item of savedCart.items) {
        const productId = String(item.product)

        quantities.set(
          productId,
          (quantities.get(productId) || 0) + Number(item.quantity)
        )
      }

      const orderItems = []
      let subtotal = 0
      const updatedStock = []

      for (const [productId, quantity] of quantities.entries()) {
        const product = await Product.findOneAndUpdate(
          {
            _id: productId,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          {
            new: true,
            session,
          }
        )

        if (!product) {
          const currentProduct = await Product.findById(productId).session(session)

          if (!currentProduct) {
            const error = new Error(
              'A product in your cart is no longer available. Please review your cart.'
            )
            error.status = 409
            throw error
          }

          const error = new Error(
            `Only ${currentProduct.stock} unit(s) of ${currentProduct.name} are currently available. Please update your cart.`
          )
          error.status = 409
          throw error
        }

        const itemSubtotal = product.price * quantity
        subtotal += itemSubtotal

        orderItems.push({
          product: product._id,
          name: product.name,
          sku: product.sku || '',
          image: product.image || '',
          material: product.material || '',
          unitPrice: product.price,
          quantity,
          subtotal: itemSubtotal,
        })

        updatedStock.push({
          productId: String(product._id),
          remainingStock: product.stock,
        })
      }

      const shippingFee = deliveryMethod === 'express' ? 250 : 0
      const orderNumber = `TW-${Date.now()}-${randomBytes(2).toString('hex').toUpperCase()}`

      const [order] = await Order.create(
        [{
          orderNumber,
          user: req.userId,
          customer: {
            fullName: customer.fullName.trim(),
            email: customer.email.trim().toLowerCase(),
            phone: customer.phone.trim(),
          },
          deliveryAddress: {
            streetAddress: deliveryAddress.streetAddress.trim(),
            apartment: String(deliveryAddress.apartment || '').trim(),
            city: deliveryAddress.city.trim(),
            state: deliveryAddress.state.trim(),
            postalCode: deliveryAddress.postalCode.trim(),
            country: 'Philippines',
          },
          deliveryMethod,
          paymentMethod,
          paymentStatus: 'pending',
          items: orderItems,
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
        }],
        { session }
      )

      const updatedUser = await User.findByIdAndUpdate(
        req.userId,
        {
          $set: {
            phone: customer.phone.trim(),
            shippingAddress: {
              streetAddress: deliveryAddress.streetAddress.trim(),
              apartment: String(deliveryAddress.apartment || '').trim(),
              city: deliveryAddress.city.trim(),
              state: deliveryAddress.state.trim(),
              postalCode: deliveryAddress.postalCode.trim(),
            },
          },
        },
        { new: true, session }
      )

      if (!updatedUser) {
        const error = new Error(
          'Your account could not be found. Please sign in again.'
        )
        error.status = 404
        throw error
      }

      savedCart.items = []
      await savedCart.save({ session })

      createdOrder = order
      remainingStock = updatedStock
    })

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! Product stock has been updated and your cart has been cleared.',
      data: {
        orderNumber: createdOrder.orderNumber,
        subtotal: createdOrder.subtotal,
        shippingFee: createdOrder.shippingFee,
        total: createdOrder.total,
        status: createdOrder.status,
        paymentMethod: createdOrder.paymentMethod,
        paymentStatus: createdOrder.paymentStatus,
        items: createdOrder.items,
        remainingStock,
      },
    })
  } catch (error) {
    console.error('Order creation error:', error.message)

    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Unable to place your order.',
    })
  } finally {
    await session.endSession()
  }
})

module.exports = router
