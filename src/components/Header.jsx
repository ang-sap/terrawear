
import { NavLink } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import logo from '../assets/terrawear-logo.svg'
import ProfileMenu from './ProfileMenu'

function Header() {
  const { cartCount } = useCart()

  const navigationLinks = [
    { name: 'Shop', path: '/shop' },
    { name: 'Cart', path: '/cart' },
  ]

  return (
    <header className="fixed top-0 left-0 z-50 w-full border-b border-[#c3c8c1] bg-[#f5f4ee]">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <img
            src={logo}
            alt="TerraWear"
            className="h-8 w-auto object-contain"
          />
        </div>

        <nav className="flex items-center gap-6">
          {navigationLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              className={({ isActive }) =>
                `relative flex items-center gap-1.5 py-1 transition-colors ${
                  isActive
                    ? 'border-b-2 border-[#1e3425] font-semibold text-[#1e3425]'
                    : 'text-[#424843] hover:text-[#1b1c19]'
                }`
              }
            >
              {link.name}

              {link.name === 'Cart' && cartCount > 0 && (
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#344b3a] text-[10px] leading-none text-white">
                  {cartCount}
                </span>
              )}
            </NavLink>
          ))}

          <ProfileMenu />
        </nav>
      </div>
    </header>
  )
}

export default Header
