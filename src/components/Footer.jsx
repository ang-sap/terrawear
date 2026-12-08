
import { Link } from 'react-router-dom'
import logo from '../assets/terrawear-logo.svg'

function Footer() {
  return (
    <footer className="w-full border-t border-[#c3c8c1] bg-[#fbf9f4]">
      <div className="mx-auto flex min-h-[100px] max-w-[1280px] flex-col items-center justify-between gap-5 px-5 py-6 sm:px-8 md:flex-row">
        <Link to="/" aria-label="TerraWear homepage">
          <img
            src={logo}
            alt="TerraWear"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center justify-center gap-6"
        >
          <Link
            to="/"
            className="text-sm text-[#424843] transition-colors hover:text-[#1e3425]"
          >
            Home
          </Link>

          <Link
            to="/shop"
            className="text-sm text-[#424843] transition-colors hover:text-[#1e3425]"
          >
            Shop
          </Link>

          <Link
            to="/about"
            className="text-sm text-[#424843] transition-colors hover:text-[#1e3425]"
          >
            About
          </Link>
        </nav>

        <p className="text-center text-xs text-[#737972]">
          © {new Date().getFullYear()} TerraWear. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer
