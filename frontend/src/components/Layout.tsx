import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import Footer from './Footer'
import Header from './Header'

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Block body on purpose: newer browsers return a Promise from scrollTo, which must not become the effect cleanup.
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app">
      <Header />
      <main className="container page">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
