
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const router = express.Router()

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    })
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: 'Authentication configuration is missing.',
    })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.userId = decoded.userId
    next()
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    })
  }
}

router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      terms,
    } = req.body

    if (
      typeof fullName !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !fullName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required fields.',
      })
    }

    if (terms !== true) {
      return res.status(400).json({
        success: false,
        message: 'You must accept the Terms of Service and Privacy Policy.',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      })
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      })
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Authentication configuration is missing.',
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await User.create({
      name: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      termsAcceptedAt: new Date(),
    })

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.status(201).json({
      success: true,
      message: 'Account registered successfully!',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'customer',
      },
      token,
    })
  } catch (error) {
    console.error('Registration error:', error.message)

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    res.status(500).json({
      success: false,
      message: 'Server error while registering account.',
    })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email and password.',
      })
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Authentication configuration is missing.',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await User.findOne({
      email: normalizedEmail,
    }).select('+password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    )

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'customer',
      },
      token,
    })
  } catch (error) {
    console.error('Login error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Server error while logging in.',
    })
  }
})

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'customer',
        phone: user.phone || '',
        shippingAddress: user.shippingAddress || {},
      },
    })
  } catch (error) {
    console.error('Fetch account error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Server error while fetching account.',
    })
  }
})

router.put('/me', authenticateToken, async (req, res) => {
  try {
    const { fullName, email } = req.body

    if (
      typeof fullName !== 'string' ||
      typeof email !== 'string' ||
      !fullName.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required fields.',
      })
    }

    const normalizedName = fullName.trim()
    const normalizedEmail = email.trim().toLowerCase()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.userId },
    })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already in use.',
      })
    }

    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    user.name = normalizedName
    user.email = normalizedEmail

    await user.save()

    res.status(200).json({
      success: true,
      message: 'Account updated successfully!',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'customer',
        phone: user.phone || '',
        shippingAddress: user.shippingAddress || {},
      },
    })
  } catch (error) {
    console.error('Update account error:', error.message)

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already in use.',
      })
    }

    res.status(500).json({
      success: false,
      message: 'Server error while updating account.',
    })
  }
})

router.put('/me/delivery-details', authenticateToken, async (req, res) => {
  try {
    const { phone, shippingAddress } = req.body
    const address = shippingAddress || {}

    if (typeof phone !== 'string' || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a contact number.',
      })
    }

    const requiredAddressFields = [
      'streetAddress',
      'city',
      'state',
      'postalCode',
    ]

    const hasMissingAddress = requiredAddressFields.some(
      (field) => typeof address[field] !== 'string' || !address[field].trim()
    )

    if (hasMissingAddress) {
      return res.status(400).json({
        success: false,
        message: 'Please complete your street address, city, province/region, and postal code.',
      })
    }

    if (typeof address.apartment !== 'undefined' && typeof address.apartment !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid apartment, unit, or barangay detail.',
      })
    }

    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    user.phone = phone.trim()
    user.shippingAddress = {
      streetAddress: address.streetAddress.trim(),
      apartment: String(address.apartment || '').trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      postalCode: address.postalCode.trim(),
    }

    await user.save()

    res.status(200).json({
      success: true,
      message: 'Contact and delivery details saved successfully!',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'customer',
        phone: user.phone,
        shippingAddress: user.shippingAddress,
      },
    })
  } catch (error) {
    console.error('Update delivery details error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Server error while saving delivery details.',
    })
  }
})

router.put('/me/password', authenticateToken, async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all password fields.',
      })
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      })
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match.',
      })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Your new password must be different from your current password.',
      })
    }

    const user = await User.findById(req.userId).select('+password')

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    const isPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password
    )

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Your current password is incorrect.',
      })
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    user.password = hashedPassword

    await user.save()

    res.status(200).json({
      success: true,
      message: 'Password updated successfully!',
    })
  } catch (error) {
    console.error('Change password error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Server error while updating password.',
    })
  }
})

router.delete('/me', authenticateToken, async (req, res) => {
  try {
    const { currentPassword } = req.body

    if (
      typeof currentPassword !== 'string' ||
      !currentPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your current password to delete your account.',
      })
    }

    const user = await User.findById(req.userId).select('+password')

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      })
    }

    const isPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password
    )

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Your current password is incorrect.',
      })
    }

    await User.findByIdAndDelete(req.userId)

    res.status(200).json({
      success: true,
      message: 'Your TerraWear account has been permanently deleted.',
    })
  } catch (error) {
    console.error('Delete account error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Server error while deleting account.',
    })
  }
})

module.exports = router
