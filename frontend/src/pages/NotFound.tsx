import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="panel state-message">
      <h1>Page not found</h1>
      <p className="muted">This page does not exist.</p>
      <Link to="/">Back to the store</Link>
    </div>
  )
}
