import { Link, NavLink } from 'react-router'
import { useCart } from '../cart'

export default function Header() {
  const { count } = useCart()
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            TO
          </span>
          Take Ownership
        </Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>
            Store
          </NavLink>
          <NavLink to="/order-lookup" data-testid="header-lookup-link">
            Order lookup
          </NavLink>
          <NavLink to="/admin" data-testid="header-admin-link">
            Admin
          </NavLink>
          <Link to="/cart" className="cart-link" data-testid="header-cart-link" aria-label={`Cart, ${count} items`}>
            Cart
            <span className="cart-count mono" data-testid="header-cart-count">
              {count}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  )
}
