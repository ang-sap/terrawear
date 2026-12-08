import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'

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
        if (isMounted) setCustomers(response.data)
      } catch (loadError) {
        if (isMounted) setError(loadError.message || 'Unable to load customers.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadCustomers()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredCustomers = customers.filter((customer) => {
    const query = search.trim().toLowerCase()
    return !query || customer.name.toLowerCase().includes(query) || customer.email.toLowerCase().includes(query)
  })

  if (loading) return <div className="py-16 text-center text-sm text-[#737972]">Loading customers...</div>

  return (
    <div className="space-y-6">
      <div className="border-b border-[#c3c8c1] pb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#54624f]">Store relationships</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3425] sm:text-4xl">Customers</h1>
        <p className="mt-2 text-sm text-[#596158]">View the customers who have registered with the TerraWear store.</p>
      </div>

      {error && <p className="rounded-md border border-[#e7b6b2] bg-[#fff7f6] px-4 py-3 text-sm text-[#93000a]" role="alert">{error}</p>}

      <section className="rounded-lg border border-[#c3c8c1] bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-semibold text-[#1e3425]">Registered Customers <span className="text-sm font-normal text-[#737972]">({customers.length})</span></h2><p className="mt-1 text-sm text-[#737972]">Administrator accounts are not included in this list.</p></div>
          <input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-md border border-[#c3c8c1] bg-white px-3 py-2 text-sm text-[#1b1c19] outline-none focus:border-[#344b3a] focus:ring-1 focus:ring-[#344b3a] sm:max-w-xs" placeholder="Search customer name or email" aria-label="Search customers" />
        </div>

        {filteredCustomers.length === 0 ? <div className="py-12 text-center text-sm text-[#737972]">No customers found.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead><tr className="border-b border-[#e4e2dd] text-xs uppercase tracking-wide text-[#737972]"><th className="pb-3 pr-4 font-semibold">Customer</th><th className="pb-3 pr-4 font-semibold">Email Address</th><th className="pb-3 pr-4 font-semibold">Orders</th><th className="pb-3 font-semibold">Joined</th></tr></thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer._id} className="border-b border-[#efeee9] last:border-0">
                    <td className="py-4 pr-4"><div className="flex items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e9eee7] text-sm font-semibold text-[#344b3a]">{customer.name?.trim().charAt(0).toUpperCase() || 'C'}</div><span className="font-semibold text-[#1e3425]">{customer.name}</span></div></td>
                    <td className="py-4 pr-4 text-[#596158]">{customer.email}</td>
                    <td className="py-4 pr-4 text-[#596158]">{customer.orderCount}</td>
                    <td className="py-4 text-[#596158]">{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('en-PH') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminCustomers
