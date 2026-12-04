const express = require('express')
const mongoose = require('mongoose')
const Product = require('../models/Product')
const Order = require('../models/Order')
const User = require('../models/User')
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateToken, requireAdmin)

router.get('/overview', async (req, res) => {
  try {
    const [productCount, customerCount, orderCount, pendingOrders, stockSummary, orderSummary, recentOrders] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: { $ne: 'admin' } }),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['placed', 'processing'] } }),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalUnits: { $sum: '$stock' },
            lowStockProducts: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', 5] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockProducts: {
              $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalOrderValue: { $sum: '$total' } } },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('orderNumber customer.fullName total status createdAt')
        .lean(),
    ])

    const stock = stockSummary[0] || {
      totalUnits: 0,
      lowStockProducts: 0,
      outOfStockProducts: 0,
    }

    res.status(200).json({
      success: true,
      data: {
        productCount,
        customerCount,
        orderCount,
        pendingOrders,
        totalUnits: stock.totalUnits,
        lowStockProducts: stock.lowStockProducts,
        outOfStockProducts: stock.outOfStockProducts,
        totalOrderValue: orderSummary[0]?.totalOrderValue || 0,
        recentOrders,
      },
    })
  } catch (error) {
    console.error('Admin overview error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to load the administrator dashboard.',
    })
  }
})

router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    })
  } catch (error) {
    console.error('Admin orders error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve orders.',
    })
  }
})

router.patch('/orders/:id/status', async (req, res) => {
  const allowedStatuses = ['placed', 'processing', 'shipped', 'completed', 'cancelled']
  const { status } = req.body

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order ID.',
    })
  }

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid order status.',
    })
  }

  const session = await mongoose.startSession()

  try {
    let updatedOrder

    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session)

      if (!order) {
        const error = new Error('Order not found.')
        error.status = 404
        throw error
      }

      if (order.status === 'cancelled' || order.status === 'completed') {
        const error = new Error('This order can no longer be changed.')
        error.status = 409
        throw error
      }

      if (status === 'cancelled') {
        if (!['placed', 'processing'].includes(order.status)) {
          const error = new Error('Only placed or processing orders can be cancelled.')
          error.status = 409
          throw error
        }

        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          )
        }
      }

      order.status = status
      await order.save({ session })
      updatedOrder = order
    })

    res.status(200).json({
      success: true,
      message: status === 'cancelled'
        ? 'Order cancelled and available product stock restored.'
        : 'Order status updated successfully.',
      data: updatedOrder,
    })
  } catch (error) {
    console.error('Update order status error:', error.message)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Unable to update order status.',
    })
  } finally {
    await session.endSession()
  }
})

router.get('/customers', async (req, res) => {
  try {
    const [customers, orderCounts] = await Promise.all([
      User.find({ role: { $ne: 'admin' } })
        .select('name email createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      Order.aggregate([
        { $group: { _id: '$user', orderCount: { $sum: 1 } } },
      ]),
    ])

    const countMap = new Map(
      orderCounts.map((entry) => [String(entry._id), entry.orderCount])
    )

    const data = customers.map((customer) => ({
      ...customer,
      orderCount: countMap.get(String(customer._id)) || 0,
    }))

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    })
  } catch (error) {
    console.error('Admin customers error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve customers.',
    })
  }
})

module.exports = router
