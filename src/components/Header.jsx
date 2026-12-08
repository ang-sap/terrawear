
import { Link, NavLink } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '../context/CartContext'
import logo from '../assets/terrawear-logo.svg'
import ProfileMenu from './ProfileMenu'

function Header() {
  const { cartCount } = useCart()

  const navigationClass = ({ isActive }) =>
    `relative py-1 text-xs font-medium transition-colors sm:text-sm ${
      isActive
        ? 'border-b-2 border-[#1e3425] font-semibold text-[#1e3425]'
        : 'text-[#424843] hover:text-[#1e3425]'
    }`

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="bg-[#344b3a] px-4 py-2 text-center text-[10px] font-medium tracking-wide text-white sm:text-xs">
        Thoughtful essentials for everyday living.
      </div>

      <div className="w-full border-b border-[#c3c8c1] bg-[#fbf9f4]">
        <div className="mx-auto grid h-16 max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
          <Link
            to="/"
            aria-label="TerraWear homepage"
            className="flex items-center justify-self-start"
          >
            <img
              src={logo}
              alt="TerraWear"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </Link>

          <nav
            aria-label="Main Navigation"
            className="flex items-center gap-4 sm:gap-7"
          >
            <NavLink to="/" end className={navigationClass}>
              Home
            </NavLink>

            <NavLink to="/shop" className={navigationClass}>
              Shop
            </NavLink>

            <NavLink to="/about" className={navigationClass}>
              About
            </NavLink>
          </nav>

          <div className="flex items-center justify-self-end gap-3 sm:gap-5">
            <Link
              to="/cart"
              aria-label={`Shopping bag, ${cartCount} items`}
              className="relative flex items-center justify-center text-[#424843] transition-colors hover:text-[#1e3425]"
            >
              <ShoppingBag size={21} strokeWidth={1.8} />

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#344b3a] px-1 text-[10px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            <ProfileMenu />
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
