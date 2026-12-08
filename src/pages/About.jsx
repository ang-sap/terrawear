
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Leaf,
  Recycle,
  Shirt,
  PackageCheck,
  Sprout,
  HeartHandshake,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import heroImage from '../assets/hero.png'

const materials = [
  {
    name: 'Organic Cotton',
    description:
      'A plant-based textile used in everyday clothing. We value its familiar feel and versatility for daily essentials.',
    detail: 'Natural Fiber',
    icon: Leaf,
  },
  {
    name: 'Recycled Wool',
    description:
      'A material that gives existing wool fibers another use, helping make better use of resources already available.',
    detail: 'Reused Fiber',
    icon: Recycle,
  },
  {
    name: 'Hemp Linen',
    description:
      'A natural plant-based textile that brings a relaxed look and a distinctive texture to everyday pieces.',
    detail: 'Plant-Based Textile',
    icon: Sprout,
  },
  {
    name: 'Bamboo Fiber',
    description:
      'A fiber used in lightweight clothing, offering another material option for comfortable everyday wear.',
    detail: 'Alternative Fiber',
    icon: Shirt,
  },
]

const pillars = [
  {
    number: '01',
    title: 'Mindful Materials',
    description:
      'We explore materials such as organic cotton, recycled wool, hemp linen, and bamboo fiber when creating our collection.',
    footer: 'Considered Material Choices',
    icon: Leaf,
  },
  {
    number: '02',
    title: 'Everyday Wearability',
    description:
      'Our goal is to offer versatile pieces that can fit naturally into your wardrobe and be worn beyond a single occasion.',
    footer: 'Made for Everyday Rotation',
    icon: Shirt,
  },
  {
    number: '03',
    title: 'Thoughtful Consumption',
    description:
      'We encourage buying with intention, taking care of garments, and making the most out of the pieces already in your closet.',
    footer: 'Wear More, Waste Less',
    icon: Recycle,
  },
]

function About() {
  const [products, setProducts] = useState([])

  useEffect(() => {
    let isMounted = true

    const loadProducts = async () => {
      try {
        const response = await apiRequest('/api/products', {
          auth: false,
        })

        if (isMounted) {
          setProducts(Array.isArray(response.data) ? response.data : [])
        }
      } catch {
        if (isMounted) {
          setProducts([])
        }
      }
    }

    loadProducts()

    return () => {
      isMounted = false
    }
  }, [])

  const firstProduct = products[0]
  const secondProduct = products[1] || products[0]

  return (
    <main className="w-full bg-[#f5f4ee] text-[#1b1c19]">
      <section className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 md:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-5">
            <span className="inline-flex items-center rounded border border-[#c3c8c1] bg-[#fbf9f4] px-3 py-1 text-xs font-medium text-[#54624f]">
              Thoughtful Essentials for Everyday Living
            </span>

            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-[#1b1c19] sm:text-5xl">
              A More Thoughtful Way to Wear Everyday.
            </h1>

            <p className="text-base leading-8 text-[#424843]">
              TerraWear was created around a simple idea: everyday clothing
              can be comfortable, versatile, and more mindful in the choices
              behind it. We bring together wearable essentials and materials
              such as organic cotton, recycled wool, hemp linen, and bamboo
              fiber.
            </p>

            <p className="text-sm leading-7 text-[#737972]">
              We believe that thoughtful fashion starts with understanding
              what we wear, how we use it, and how long we keep it.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded bg-[#344b3a] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1e3425]"
              >
                Explore the Collection
                <ArrowRight size={17} />
              </Link>

              <a
                href="#materials"
                className="inline-flex items-center gap-2 rounded border border-[#c3c8c1] bg-white px-5 py-3 text-sm font-medium text-[#1e3425] transition-colors hover:border-[#54624f] hover:bg-[#efeee9]"
              >
                Our Materials
              </a>
            </div>
          </div>

          <div className="grid grid-cols-12 items-stretch gap-4 lg:col-span-7">
            <div className="col-span-7 rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-3">
              <div className="aspect-square overflow-hidden rounded bg-[#efeee9]">
                <img
                  src={firstProduct?.image || heroImage}
                  alt={firstProduct?.alt || firstProduct?.name || 'TerraWear clothing collection'}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col gap-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-[#424843]">
                  {firstProduct?.material || 'Thoughtful Material Choices'}
                </span>

                <span className="text-xs text-[#54624f]">
                  TerraWear Collection
                </span>
              </div>
            </div>

            <div className="col-span-5 mt-8 rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-3">
              <div className="aspect-square overflow-hidden rounded bg-[#efeee9]">
                <img
                  src={secondProduct?.image || heroImage}
                  alt={secondProduct?.alt || secondProduct?.name || 'TerraWear everyday essentials'}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="pt-3">
                <span className="block text-xs font-medium text-[#424843]">
                  {secondProduct?.material || 'Everyday Essentials'}
                </span>

                <span className="mt-1 block text-xs text-[#54624f]">
                  Designed for daily wear
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 pb-12 sm:px-8">
        <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#c3c8c1] bg-white md:grid-cols-3 md:divide-x md:divide-y-0 divide-y divide-[#c3c8c1]">
          <div className="flex flex-col justify-between p-7 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#54624f]">
                MATERIALS
              </span>
              <Leaf size={21} className="text-[#344b3a]" />
            </div>

            <div>
              <h2 className="text-xl font-semibold text-[#1e3425]">
                Thoughtful Material Choices
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#737972]">
                Discover different textiles, including plant-based and
                recycled materials, throughout our collection.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-7 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#54624f]">
                DESIGN
              </span>
              <Shirt size={21} className="text-[#344b3a]" />
            </div>

            <div>
              <h2 className="text-xl font-semibold text-[#1e3425]">
                Made for Everyday Wear
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#737972]">
                Versatile essentials that can become regular pieces in your
                everyday wardrobe.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-7 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#54624f]">
                PHILOSOPHY
              </span>
              <HeartHandshake size={21} className="text-[#344b3a]" />
            </div>

            <div>
              <h2 className="text-xl font-semibold text-[#1e3425]">
                A Mindful Approach
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#737972]">
                Encouraging intentional choices, garment care, and longer
                use of the clothing we own.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="pillars"
        className="scroll-mt-24 border-t border-[#c3c8c1] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#54624f]">
              What We Believe In
            </span>

            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#1b1c19]">
              Our Three Pillars
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#424843] sm:text-base">
              These principles guide how we think about our materials,
              our clothing, and the way we approach everyday fashion.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {pillars.map((pillar) => {
              const Icon = pillar.icon

              return (
                <article
                  key={pillar.number}
                  className="flex flex-col justify-between rounded-lg border border-[#c3c8c1] bg-white p-7 transition-colors hover:border-[#54624f] sm:p-8"
                >
                  <div>
                    <div className="mb-6 flex h-11 w-11 items-center justify-center rounded border border-[#c3c8c1] bg-[#f5f4ee]">
                      <Icon size={22} className="text-[#344b3a]" />
                    </div>

                    <h3 className="text-lg font-semibold text-[#1b1c19]">
                      {pillar.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-[#424843]">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="mt-7 flex items-center justify-between border-t border-[#e4e2dd] pt-5">
                    <span className="text-xs font-medium text-[#54624f]">
                      {pillar.footer}
                    </span>

                    <span className="text-xs font-semibold text-[#1e3425]">
                      {pillar.number}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section
        id="materials"
        className="scroll-mt-24 border-t border-[#c3c8c1] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#54624f]">
                From Fiber to Finished Piece
              </span>

              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#1b1c19]">
                Getting to Know Our Materials
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#424843]">
                The materials used in clothing matter. We want our customers
                to have a better understanding of the different fibers
                featured in the TerraWear collection and the choices behind
                each piece.
              </p>

              <Link
                to="/shop"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#344b3a] transition-colors hover:text-[#1e3425]"
              >
                Browse our products
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-white lg:col-span-8">
              {materials.map((material, index) => {
                const Icon = material.icon

                return (
                  <div
                    key={material.name}
                    className={`grid grid-cols-1 gap-4 p-6 sm:grid-cols-12 sm:items-start sm:p-7 ${
                      index !== materials.length - 1
                        ? 'border-b border-[#c3c8c1]'
                        : ''
                    }`}
                  >
                    <div className="sm:col-span-4">
                      <div className="flex items-center gap-2">
                        <Icon size={20} className="text-[#344b3a]" />

                        <h3 className="text-base font-semibold text-[#1e3425]">
                          {material.name}
                        </h3>
                      </div>

                      <span className="mt-2 inline-block text-xs font-medium text-[#54624f]">
                        {material.detail}
                      </span>
                    </div>

                    <div className="sm:col-span-8">
                      <p className="text-sm leading-7 text-[#424843]">
                        {material.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 pb-14 sm:px-8 sm:pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-[#344b3a] p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <PackageCheck size={25} className="mb-4 text-[#d5e4cb]" />

            <h2 className="text-2xl font-semibold tracking-tight">
              Choose Pieces with Intention.
            </h2>

            <p className="mt-2 text-sm leading-7 text-[#e4e9e1]">
              Explore everyday essentials and find pieces that fit your
              style and your daily routine.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex shrink-0 items-center gap-2 rounded bg-[#fbf9f4] px-5 py-3 text-sm font-semibold text-[#1e3425] transition-colors hover:bg-[#d5e4cb]"
          >
            Shop TerraWear
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  )
}

export default About
