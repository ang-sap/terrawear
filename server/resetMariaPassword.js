
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const dns = require('dns')

require('dotenv').config()

dns.setServers(['1.1.1.1', '8.8.8.8'])

const User = require('./models/User')

async function resetMariaPassword() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing from your .env file.')
    }

    await mongoose.connect(process.env.MONGODB_URI)

    console.log('MongoDB Atlas connected successfully!')

    const user = await User.findOne({
      email: 'maria.santos.test@example.com',
    }).select('+password')

    if (!user) {
      throw new Error('Maria Santos account was not found.')
    }

    user.password = await bcrypt.hash('MariaAdmin2026!TW', 10)
    user.role = 'admin'

    await user.save()

    console.log('Maria Santos account updated successfully!')
    console.log('Email: maria.santos.test@example.com')
    console.log('Role: admin')
    console.log('Password: MariaAdmin2026!TW')
  } catch (error) {
    console.error('Password reset failed:', error.message)
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  }
}

resetMariaPassword()
