const mongoose = require('mongoose')
const dns = require('dns')
require('dotenv').config()

dns.setServers(['1.1.1.1', '8.8.8.8'])

const Product = require('./models/Product')

const initialProducts = [
  {
    sku: 'TW-0149',
    category: 'tops',
    material: '100% GOTS Organic Cotton',
    name: 'Organic Cotton Relaxed Tee',
    description: 'A relaxed everyday tee made with certified organic cotton for breathable comfort.',
    price: 1890,
    stock: 10,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCv9OqBRZEsD3da4pXkd-UL0sJyKaEny__baEkdn4kMK10aGF_bbF7V0-1fRzVU9WA-kqkYTZ6GHhGV7q8_cuUzJL8qVPa4gdLyJy3iSjxkD_zXWL1-CYM5Be4qVvcmL3V2j7nCathMVGNFOVUdCcaHxbeVYCeMRaKubWcPC0NaGjp5UY1aQM80qiwvzrI6piny_-j6YsHEi_IKsEeb2zNFlJs1foSC0Ad4kSzcleXC',
    alt: 'Organic Cotton Relaxed Tee neatly folded on natural raw linen textile',
  },
  {
    sku: 'TW-0284',
    category: 'knitwear',
    material: '70% Recycled Wool, 30% Alpaca',
    name: 'Recycled Wool Knit Cardigan',
    description: 'A warm knit cardigan made with recycled wool and alpaca for a soft layered look.',
    price: 5890,
    stock: 10,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVb4rQpzmLL3Cnqvs0apfaaP17QjBWkM3KKeGpE5Wmq2BHRvlfq8EA_mPOPaj9O7jKIepYtvL-hr7PybWzMBigl1zl7ZsekOcVllmrE1VcnNxK2fDIuOpw-QcW-LkeExHbXIRODNcuTQTNOu5xl72KJmYdN2XaOMdQy2opyaPYqfubsTrvrmHWfPu6UyQk4wSmdlbreR0N9bWMlKhn8XjT51w3UxX5z0JMXdbhw3Ox',
    alt: 'Recycled Wool Knit Cardigan in earthy forest moss green folded on wooden table',
  },
  {
    sku: 'TW-0391',
    category: 'bottoms',
    material: '55% Hemp, 45% Organic Linen',
    name: 'Hemp Linen Relaxed Trousers',
    description: 'Relaxed trousers made with a breathable hemp and organic linen blend.',
    price: 4190,
    stock: 10,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAUb-Q1nRdmET2PnZcO8izDEmhYQikilh4wMpYQiuzfbGxSFjaHakgtUlYjB6ddfY7TH_GOpZe_V3OvmYW0-dBJZtGXJ8A8W1QUEwwqcZDwtPOmXxgYE2eTIoHPITEUlQkH2x-bx8aj6ozFaxYmQSj6kjhhpISCjzWd-z8EukPuLuVXRKJwomGgCU4cBPucz7YHjdQtiAL2fSjN3Ms1ZdVAHT3Dvj-lS3egRVEaAl2r',
    alt: 'Hemp Linen Relaxed Trousers in warm unbleached oat tone carefully folded',
  },
  {
    sku: 'TW-0412',
    category: 'outerwear',
    material: '100% Moso Bamboo Fiber',
    name: 'Bamboo Fiber Work Overshirt',
    description: 'A versatile work overshirt made with smooth Moso bamboo fiber.',
    price: 4590,
    stock: 10,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAXpjfrwq0Z3j0LWdnINumSqbOk1fuTTfgyKkeRJoH1I-VOCThsF_fndKv_8wYlUOO83oBO_Ye7JPvtTc_jNK8ds7ldagspU3m15zO3hUGHFqQ_OV5Vk5fdQ34_7WSzt5NyfvhfL-8Op_FKQTFFL9QBCzJFi_BgG7czmtYX4FtLH7Scza8OPJKs_o4AUuPxvXTYDl4PWg6zZO8y2GsS9sKt_mD8OeCy7hBkURNg2VmV',
    alt: 'Bamboo Fiber Work Overshirt in washed charcoal slate lay flat on cloth',
  },
]

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing. Check server/.env.')
    }

    await mongoose.connect(process.env.MONGODB_URI)

    let inserted = 0
    let supplemented = 0

    for (const product of initialProducts) {
      let existing = await Product.findOne({
        $or: [{ sku: product.sku }, { name: product.name }],
      })

      if (!existing) {
        await Product.create(product)
        inserted += 1
        continue
      }

      let changed = false

      for (const field of ['sku', 'material', 'description', 'image', 'alt']) {
        if (!existing[field] && product[field]) {
          existing[field] = product[field]
          changed = true
        }
      }

      if (!existing.category && product.category) {
        existing.category = product.category
        changed = true
      }

      if (changed) {
        await existing.save()
        supplemented += 1
      }
    }

    console.log(`Product seed complete. ${inserted} inserted, ${supplemented} existing products supplemented. Existing prices and stock quantities were preserved.`)
  } catch (error) {
    console.error('Product seeding failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seedProducts()
