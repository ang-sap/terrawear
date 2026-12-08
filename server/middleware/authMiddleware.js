const jwt = require('jsonwebtoken')
const User = require('../models/User')

async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null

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
    const user = await User.findById(decoded.userId).select('role')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      })
    }

    req.userId = String(user._id)
    req.authUser = user
    next()
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    })
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = req.authUser || await User.findById(req.userId).select('role')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      })
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrator access is required.',
      })
    }

    req.user = user
    next()
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Unable to verify administrator access.',
    })
  }
}

module.exports = { authenticateToken, requireAdmin }
