import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { AdminAuthProvider } from './context/AdminAuthContext.jsx';
import ProtectedAdminRoute from './components/admin/ProtectedAdminRoute.jsx';
import TrackOrderPage from './pages/TrackOrderPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import DashboardPage from './pages/admin/DashboardPage.jsx';
import ProductsPage from './pages/admin/ProductsPage.jsx';
import CategoriesPage from './pages/admin/CategoriesPage.jsx';
import OrdersPage from './pages/admin/OrdersPage.jsx';
import CustomersPage from './pages/admin/CustomersPage.jsx';
import AnalyticsPage from './pages/admin/AnalyticsPage.jsx';
import SettingsPage from './pages/admin/SettingsPage.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AdminAuthProvider>
        <Routes>
          {/* Public Jnapika Storefront */}
          <Route path="/" element={<App />} />

          {/* Secure Customer Order Tracking */}
          <Route path="/track" element={<TrackOrderPage />} />

          {/* Admin Login (no public registration) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AdminAuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
