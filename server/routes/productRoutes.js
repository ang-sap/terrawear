const express = require('express')
const mongoose = require('mongoose')
const { randomBytes } = require('crypto')
const Product = require('../models/Product')
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware')

const router = express.Router()

function generateSku() {
  return `TW-${randomBytes(3).toString('hex').toUpperCase()}`
}

function productFields(body, isUpdate = false) {
  body = body || {}
  const fields = [
    'name',
    'sku',
    'category',
    'material',
    'description',
    'price',
    'image',
    'alt',
    'stock',
  ]
  const payload = {}

  for (const field of fields) {
    if (body[field] !== undefined) {
      payload[field] = body[field]
    }
  }

  if (!payload.sku) {
    if (isUpdate) {
      delete payload.sku
    } else {
      payload.sku = generateSku()
    }
  }

  if (payload.name !== undefined) payload.name = String(payload.name).trim()
  if (payload.sku !== undefined) payload.sku = String(payload.sku).trim().toUpperCase()
  if (payload.category !== undefined) payload.category = String(payload.category).trim().toLowerCase()
  if (payload.material !== undefined) payload.material = String(payload.material).trim()
  if (payload.description !== undefined) payload.description = String(payload.description).trim()
  if (payload.image !== undefined) payload.image = String(payload.image).trim()
  if (payload.alt !== undefined) payload.alt = String(payload.alt).trim()

  if (payload.price !== undefined) payload.price = Number(payload.price)
  if (payload.stock !== undefined) payload.stock = Number(payload.stock)

  if (payload.price !== undefined && (!Number.isFinite(payload.price) || payload.price < 0)) {
    throw new Error('Price must be a valid number greater than or equal to zero.')
  }

  if (payload.stock !== undefined && (!Number.isInteger(payload.stock) || payload.stock < 0)) {
    throw new Error('Stock must be a whole number greater than or equal to zero.')
  }

  if (payload.image && !/^https?:\/\//i.test(payload.image)) {
    throw new Error('Product image must be a valid HTTP or HTTPS URL.')
  }

  if (!isUpdate) {
    for (const field of ['name', 'category', 'description', 'price', 'stock']) {
      if (payload[field] === undefined || payload[field] === '') {
        throw new Error(`The ${field} field is required.`)
      }
    }
  }

  return payload
}

router.get('/', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve products.',
    })
  }
})

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const product = await Product.findById(req.params.id)

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    res.status(200).json({
      success: true,
      data: product,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve product.',
    })
  }
})

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const payload = productFields(req.body)
    const product = await Product.create(payload)

    res.status(201).json({
      success: true,
      message: 'Product created successfully!',
      data: product,
    })
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400

    res.status(status).json({
      success: false,
      message: error.code === 11000
        ? 'A product with this SKU already exists.'
        : error.message,
    })
  }
})

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const payload = productFields(req.body, true)
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: payload },
      { new: true, runValidators: true }
    )

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully!',
      data: product,
    })
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400

    res.status(status).json({
      success: false,
      message: error.code === 11000
        ? 'A product with this SKU already exists.'
        : error.message,
    })
  }
})

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const product = await Product.findByIdAndDelete(req.params.id)

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully!',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to delete product.',
    })
  }
})

module.exports = router
