
import { Outlet } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'

function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f4ee] font-sans text-[#1b1c19]">
      <Header />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

export default StoreLayout
