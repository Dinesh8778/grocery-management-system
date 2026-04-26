// [APP] Root component with routing and auth guards
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import useAuth from './hooks/useAuth';

// Layout
import Sidebar from './components/Layout/Sidebar';
import Navbar from './components/Layout/Navbar';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import Inventory from './pages/Inventory';
import Customers from './pages/Customers';
import Feedback from './pages/Feedback';
import Analytics from './pages/Analytics';

import Wholesalers from './pages/Wholesalers';
import PurchaseOrders from './pages/PurchaseOrders';
import LowStockAlerts from './pages/LowStockAlerts';
import WhatsAppLogs from './pages/WhatsAppLogs';

// Protected route: redirect to /login if not authenticated
const PrivateRoute = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

// Admin-only route: show 403 if not admin
const AdminRoute = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-5xl mb-4">🚫</p>
          <h2 className="text-xl font-semibold text-gray-800">Access Denied</h2>
          <p className="text-gray-500 mt-2">This page requires admin privileges.</p>
        </div>
      </div>
    );
  }
  return <Outlet />;
};

// App layout wrapper with sidebar + navbar
const AppLayout = () => (
  <div className="flex h-screen overflow-hidden bg-gray-50">
    <Sidebar />
    <div className="flex-1 flex flex-col overflow-hidden">
      <Navbar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  </div>
);

const AppRoutes = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={user?.role === 'admin' ? '/dashboard' : '/billing'} replace /> : <Login />}
      />

      {/* Protected routes with layout */}
      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          {/* Admin-only routes */}
          <Route element={<AdminRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/analytics" element={<Analytics />} />
            
            <Route path="/wholesalers" element={<Wholesalers />} />
            <Route path="/purchase-orders" element={<PurchaseOrders />} />
            <Route path="/low-stock-alerts" element={<LowStockAlerts />} />
            <Route path="/whatsapp-logs" element={<WhatsAppLogs />} />
          </Route>

          {/* Cashier + Admin routes */}
          <Route path="/billing" element={<Billing />} />
        </Route>
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<Navigate to={isAuthenticated ? (user?.role === 'admin' ? '/dashboard' : '/billing') : '/login'} replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
