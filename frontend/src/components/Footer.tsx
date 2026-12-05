import { Link } from 'react-router'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>Take Ownership · Refurbished laptops, phones and tablets · Prices in VND</span>
        <span>
          Device photos from Wikimedia Commons. <Link to="/credits">Photo credits</Link>
        </span>
      </div>
    </footer>
  )
}
