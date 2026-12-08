
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const dns = require('dns')

require('dotenv').config()

dns.setServers(['1.1.1.1', '8.8.8.8'])

const productRoutes = require('./routes/productRoutes')
const authRoutes = require('./routes/authRoutes')
const orderRoutes = require('./routes/orderRoutes')
const cartRoutes = require('./routes/cartRoutes')
const adminRoutes = require('./routes/adminRoutes')
const accountRoutes = require('./routes/accountRoutes')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'TerraWear API server is running!',
  })
})

app.use('/api/products', productRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/account', accountRoutes)

async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing. Check your .env file.')
    }

    await mongoose.connect(process.env.MONGODB_URI, { family: 4 })

    console.log('MongoDB Atlas connected successfully!')

    app.listen(PORT, () => {
      console.log(`TerraWear server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
