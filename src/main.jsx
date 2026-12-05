import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import '@fontsource-variable/archivo/wght.css'
import './styles/global.css'
import { AnnouncerProvider } from './context/AnnouncerContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import HomePage from './pages/HomePage.jsx'
import ProductListPage from './pages/ProductListPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import CartPage from './pages/CartPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import OrderConfirmedPage from './pages/OrderConfirmedPage.jsx'

// El panel se descarga aparte, solo cuando un administrador entra en /admin:
// los clientes no cargan ese código.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders.jsx'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts.jsx'))
const AdminProductForm = lazy(() => import('./pages/admin/AdminProductForm.jsx'))

const loading = <div className="container section" aria-busy="true" />

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/categoria/:slug', element: <ProductListPage /> },
      { path: '/buscar', element: <ProductListPage /> },
      { path: '/producto/:slug', element: <ProductPage /> },
      { path: '/carrito', element: <CartPage /> },
      { path: '/entrar', element: <LoginPage /> },
      { path: '/registro', element: <RegisterPage /> },
      { path: '/pedido/confirmado', element: <OrderConfirmedPage /> },
      {
        path: '/cuenta',
        element: (
          <RequireAuth>
            <AccountPage />
          </RequireAuth>
        ),
      },
      {
        path: '/admin',
        element: (
          <RequireAdmin>
            <Suspense fallback={loading}>
              <AdminLayout />
            </Suspense>
          </RequireAdmin>
        ),
        children: [
          { index: true, element: <Suspense fallback={loading}><AdminDashboard /></Suspense> },
          { path: 'pedidos', element: <Suspense fallback={loading}><AdminOrders /></Suspense> },
          { path: 'productos', element: <Suspense fallback={loading}><AdminProducts /></Suspense> },
          { path: 'productos/:id', element: <Suspense fallback={loading}><AdminProductForm /></Suspense> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AnnouncerProvider>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={router} />
        </CartProvider>
      </AuthProvider>
    </AnnouncerProvider>
  </StrictMode>,
)
