
const express = require('express')
const User = require('../models/User')
const Order = require('../models/Order')
const { authenticateToken } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateToken)

const requiredAddressFields = [
  'label',
  'recipientName',
  'streetAddress',
  'city',
  'state',
  'postalCode',
  'phone',
]

function validateAddress(data) {
  return requiredAddressFields.every(
    (field) =>
      typeof data[field] === 'string' &&
      data[field].trim().length > 0
  ) && (
    typeof data.apartment === 'undefined' ||
    typeof data.apartment === 'string'
  )
}

function addressData(data) {
  return {
    label: data.label.trim(),
    recipientName: data.recipientName.trim(),
    streetAddress: data.streetAddress.trim(),
    apartment: String(data.apartment || '').trim(),
    city: data.city.trim(),
    state: data.state.trim(),
    postalCode: data.postalCode.trim(),
    phone: data.phone.trim(),
    isDefault: Boolean(data.isDefault),
  }
}

function hasLegacyAddress(user) {
  const address = user.shippingAddress || {}

  return Boolean(
    address.streetAddress &&
    address.city &&
    address.state &&
    address.postalCode
  )
}

function syncDefaultAddress(user) {
  if (!user.addresses.length) {
    user.phone = ''
    user.shippingAddress = {
      streetAddress: '',
      apartment: '',
      city: '',
      state: '',
      postalCode: '',
    }
    return
  }

  let defaultAddress = user.addresses.find((address) => address.isDefault)

  if (!defaultAddress) {
    defaultAddress = user.addresses[0]
    defaultAddress.isDefault = true
  }

  user.addresses.forEach((address) => {
    address.isDefault = String(address._id) === String(defaultAddress._id)
  })

  user.phone = defaultAddress.phone
  user.shippingAddress = {
    streetAddress: defaultAddress.streetAddress,
    apartment: defaultAddress.apartment || '',
    city: defaultAddress.city,
    state: defaultAddress.state,
    postalCode: defaultAddress.postalCode,
  }
}

async function loadAndMigrateAddresses(user) {
  if (!Array.isArray(user.addresses)) {
    user.addresses = []
  }

  if (user.addresses.length === 0 && hasLegacyAddress(user)) {
    user.addresses.push({
      label: 'Home',
      recipientName: user.name,
      streetAddress: user.shippingAddress.streetAddress,
      apartment: user.shippingAddress.apartment || '',
      city: user.shippingAddress.city,
      state: user.shippingAddress.state,
      postalCode: user.shippingAddress.postalCode,
      phone: user.phone || '',
      isDefault: true,
    })
  }

  if (user.addresses.length > 0 && hasLegacyAddress(user)) {
    const defaultAddress =
      user.addresses.find((address) => address.isDefault) ||
      user.addresses[0]

    defaultAddress.streetAddress = user.shippingAddress.streetAddress
    defaultAddress.apartment = user.shippingAddress.apartment || ''
    defaultAddress.city = user.shippingAddress.city
    defaultAddress.state = user.shippingAddress.state
    defaultAddress.postalCode = user.shippingAddress.postalCode

    if (user.phone) {
      defaultAddress.phone = user.phone
    }
  }

  syncDefaultAddress(user)
  await user.save()

  return user.addresses
}

router.get('/addresses', async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    const addresses = await loadAndMigrateAddresses(user)

    res.status(200).json({
      success: true,
      data: {
        addresses,
      },
    })
  } catch (error) {
    console.error('Fetch addresses error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to load saved addresses.',
    })
  }
})

router.post('/addresses', async (req, res) => {
  try {
    if (!validateAddress(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required address fields.',
      })
    }

    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    await loadAndMigrateAddresses(user)

    const shouldBeDefault =
      user.addresses.length === 0 ||
      Boolean(req.body.isDefault)

    const newAddress = addressData(req.body)

    newAddress.isDefault = shouldBeDefault

    if (shouldBeDefault) {
      user.addresses.forEach((address) => {
        address.isDefault = false
      })
    }

    user.addresses.push(newAddress)

    syncDefaultAddress(user)
    await user.save()

    res.status(201).json({
      success: true,
      message: 'Address saved successfully!',
      data: {
        addresses: user.addresses,
      },
    })
  } catch (error) {
    console.error('Add address error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to save address.',
    })
  }
})

router.put('/addresses/:addressId', async (req, res) => {
  try {
    if (!validateAddress(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required address fields.',
      })
    }

    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    await loadAndMigrateAddresses(user)

    const address = user.addresses.id(req.params.addressId)

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Saved address not found.',
      })
    }

    const wasDefault = address.isDefault
    const updatedAddress = addressData(req.body)

    if (updatedAddress.isDefault) {
      user.addresses.forEach((item) => {
        item.isDefault = false
      })
    }

    Object.assign(address, updatedAddress)

    if (wasDefault && !updatedAddress.isDefault) {
      const anotherDefault = user.addresses.find(
        (item) => item.isDefault
      )

      if (!anotherDefault) {
        address.isDefault = true
      }
    }

    syncDefaultAddress(user)
    await user.save()

    res.status(200).json({
      success: true,
      message: 'Address updated successfully!',
      data: {
        addresses: user.addresses,
      },
    })
  } catch (error) {
    console.error('Update address error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to update address.',
    })
  }
})

router.patch('/addresses/:addressId/default', async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    await loadAndMigrateAddresses(user)

    const address = user.addresses.id(req.params.addressId)

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Saved address not found.',
      })
    }

    user.addresses.forEach((item) => {
      item.isDefault = String(item._id) === String(address._id)
    })

    syncDefaultAddress(user)
    await user.save()

    res.status(200).json({
      success: true,
      message: 'Default address updated!',
      data: {
        addresses: user.addresses,
      },
    })
  } catch (error) {
    console.error('Set default address error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to update default address.',
    })
  }
})

router.delete('/addresses/:addressId', async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    await loadAndMigrateAddresses(user)

    const address = user.addresses.id(req.params.addressId)

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Saved address not found.',
      })
    }

    user.addresses.pull(req.params.addressId)

    syncDefaultAddress(user)
    await user.save()

    res.status(200).json({
      success: true,
      message: 'Address removed successfully!',
      data: {
        addresses: user.addresses,
      },
    })
  } catch (error) {
    console.error('Remove address error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to remove address.',
    })
  }
})

router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.userId,
    })
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      data: {
        orders,
      },
    })
  } catch (error) {
    console.error('Fetch order history error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to load order history.',
    })
  }
})

module.exports = router
