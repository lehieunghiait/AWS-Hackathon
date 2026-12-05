import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { CartProvider } from './cart'
import { CompareProvider } from './compare'
import Layout from './components/Layout'
import AdminOrders from './pages/AdminOrders'
import AdminOverview from './pages/AdminOverview'
import AdminProductForm from './pages/AdminProductForm'
import AdminProducts from './pages/AdminProducts'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Compare from './pages/Compare'
import Confirmation from './pages/Confirmation'
import Credits from './pages/Credits'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import OrderLookup from './pages/OrderLookup'
import Product from './pages/Product'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <CompareProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="products/:id" element={<Product />} />
              <Route path="compare" element={<Compare />} />
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="orders/:code" element={<Confirmation />} />
              <Route path="order-lookup" element={<OrderLookup />} />
              <Route path="admin" element={<Navigate to="/admin/products" replace />} />
              <Route path="admin/overview" element={<AdminOverview />} />
              <Route path="admin/products" element={<AdminProducts />} />
              <Route path="admin/products/new" element={<AdminProductForm />} />
              <Route path="admin/products/:id/edit" element={<AdminProductForm />} />
              <Route path="admin/orders" element={<AdminOrders />} />
              <Route path="credits" element={<Credits />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
        </CompareProvider>
      </CartProvider>
    </QueryClientProvider>
  )
}
