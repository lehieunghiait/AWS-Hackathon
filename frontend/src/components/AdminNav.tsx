import { NavLink } from 'react-router'

export default function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Admin">
      <span className="eyebrow">Admin</span>
      <NavLink to="/admin/overview">Overview</NavLink>
      <NavLink to="/admin/products">Products</NavLink>
      <NavLink to="/admin/orders">Orders</NavLink>
    </nav>
  )
}
