
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const inputClass =
  'w-full rounded-md border border-[#c3c8c1] bg-[#fbf9f4] px-3.5 py-2.5 text-sm text-[#1b1c19] outline-none transition-colors placeholder:text-[#737972] focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a]'

const formatDate = (date) => {
  if (!date) return '—'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '—'

  return parsedDate.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function AdminCustomers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadCustomers = async () => {
      try {
        const response = await apiRequest('/api/admin/customers')

        if (isMounted) {
          setCustomers(response.data)
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError.message || 'Unable to load customers.'
          )
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadCustomers()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return customers.filter((customer) => {
      const name = (customer.name || '').toLowerCase()
      const email = (customer.email || '').toLowerCase()

      return !query || name.includes(query) || email.includes(query)
    })
  }, [customers, search])

  const totalOrders = customers.reduce(
    (total, customer) => total + Number(customer.orderCount || 0),
    0
  )

  const customersWithOrders = customers.filter(
    (customer) => Number(customer.orderCount || 0) > 0
  ).length

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[#737972]">
        Loading customers...
      </div>
    )
  }

  return (
    <div className="space-y-7 text-[#1b1c19]">
      <section className="border-b border-[#c3c8c1] pb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">
          Store management
        </p>

        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">
          Customers
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-[#424843]">
          View registered customers and their purchasing activity
          across your TerraWear storefront.
        </p>
      </section>

      {error && (
        <div
          className="flex items-start gap-2 rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]"
          role="alert"
        >
          <span className="material-symbols-outlined text-[19px]">
            error
          </span>
          <p>{error}</p>
        </div>
      )}

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        aria-label="Customer statistics"
      >
        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Registered Customers
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              group
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
              {customers.length.toLocaleString('en-PH')}
            </p>

            <p className="mt-1 text-xs text-[#737972]">
              Customer accounts
            </p>
          </div>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Customers with Orders
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              shopping_bag
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
              {customersWithOrders.toLocaleString('en-PH')}
            </p>

            <p className="mt-1 text-xs text-[#737972]">
              Customers with at least one recorded order
            </p>
          </div>
        </article>

        <article className="flex min-h-[130px] flex-col justify-between rounded-lg border border-[#c3c8c1] bg-[#fbf9f4] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-[#596158]">
              Total Customer Orders
            </p>

            <span className="material-symbols-outlined text-[21px] text-[#54624f]">
              receipt_long
            </span>
          </div>

          <div>
            <p className="text-3xl font-semibold tracking-tight text-[#1e3425]">
              {totalOrders.toLocaleString('en-PH')}
            </p>

            <p className="mt-1 text-xs text-[#737972]">
              Orders associated with customer accounts
            </p>
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#c3c8c1] bg-[#fbf9f4]">
        <div className="flex flex-col gap-4 border-b border-[#c3c8c1] px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1e3425]">
              Registered Customers
            </h2>

            <p className="mt-1 text-sm text-[#737972]">
              Customer accounts registered in your storefront.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-[#737972]">
              search
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${inputClass} pl-10`}
              placeholder="Search customer name or email"
              aria-label="Search customers"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e2dd] bg-white px-5 py-3 sm:px-6">
          <p className="text-xs text-[#737972]">
            Showing {filteredCustomers.length} of {customers.length} customers
          </p>

          <p className="text-xs text-[#737972]">
            Administrator accounts are excluded.
          </p>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <span className="material-symbols-outlined text-4xl text-[#737972]">
              group
            </span>

            <p className="mt-3 font-semibold text-[#1e3425]">
              No customers found
            </p>

            <p className="mt-1 text-sm text-[#737972]">
              No customer records match your search.
            </p>

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-4 text-sm font-semibold text-[#344b3a] underline underline-offset-4 hover:text-[#1e3425]"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e2dd] bg-[#f5f4ee] text-[11px] uppercase tracking-wide text-[#737972]">
                  <th className="px-5 py-3 font-semibold sm:px-6">
                    Customer
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Email Address
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Orders
                  </th>

                  <th className="px-5 py-3 font-semibold sm:px-6">
                    Date Joined
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => {
                  const initials = (customer.name || 'Customer')
                    .trim()
                    .charAt(0)
                    .toUpperCase()

                  return (
                    <tr
                      key={customer._id}
                      className="border-b border-[#efeee9] transition-colors last:border-0 hover:bg-white"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c3c8c1] bg-[#e9eee7] text-sm font-semibold text-[#344b3a]">
                            {initials}
                          </div>

                          <span className="font-semibold text-[#1e3425]">
                            {customer.name || 'Customer'}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-[#596158]">
                        {customer.email}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex min-w-9 items-center justify-center rounded-full bg-[#e9eee7] px-2.5 py-1 text-xs font-semibold text-[#344b3a]">
                          {Number(customer.orderCount || 0)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-[#596158] sm:px-6">
                        {formatDate(customer.createdAt)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminCustomers
