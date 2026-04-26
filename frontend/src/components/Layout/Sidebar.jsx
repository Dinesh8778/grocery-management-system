// [LAYOUT] Sidebar - navigation with role-based links
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Badge from '../UI/Badge';
import ReorderBadge from '../ReorderBadge';

const navItems = [
  { to: '/dashboard',  label: 'Dashboard',  icon: '📊', roles: ['admin'] },
  { to: '/billing',    label: 'Billing',     icon: '🧾', roles: ['admin', 'cashier'] },
  { to: '/inventory',  label: 'Inventory',   icon: '📦', roles: ['admin'] },
  { to: '/customers',  label: 'Customers',   icon: '👥', roles: ['admin'] },
  { to: '/feedback',   label: 'Feedback',    icon: '⭐', roles: ['admin'] },
  { to: '/analytics',  label: 'Analytics',   icon: '📈', roles: ['admin'] },
  { to: '/wholesalers',      label: 'Wholesalers',      icon: '🏢', roles: ['admin'] },
  { to: '/purchase-orders',  label: 'Purchase Orders',  icon: '📋', roles: ['admin'], hasBadge: true },
  { to: '/low-stock-alerts', label: 'Low Stock Alerts', icon: '⚠️', roles: ['admin'], hasBadge: true },
  { to: '/whatsapp-logs',    label: 'WhatsApp Logs',    icon: '💬', roles: ['admin'] },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <aside className="w-64 min-h-screen bg-primary-900 text-white flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-primary-800">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🛒</span>
          <div>
            <h1 className="font-bold text-lg leading-tight">Fresh Mart</h1>
            <p className="text-primary-300 text-xs">Management System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-700 text-white'
                  : 'text-primary-200 hover:bg-primary-800 hover:text-white'
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            <span className="flex-1 text-left">{item.label}</span>
            {item.hasBadge && <ReorderBadge />}
          </NavLink>
        ))}
      </nav>

      {/* User info + logout */}
      <div className="px-4 py-4 border-t border-primary-800">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-sm font-bold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <Badge label={user?.role} color={user?.role} className="mt-0.5" />
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-primary-200 hover:bg-primary-800 hover:text-white transition"
        >
          <span>🚪</span> Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
