// [LAYOUT] Navbar - page title and user info
import React from 'react';
import { useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Badge from '../UI/Badge';

const pageTitles = {
  '/dashboard':  'Dashboard',
  '/billing':    'Point of Sale',
  '/inventory':  'Inventory Management',
  '/customers':  'Customers',
  '/feedback':   'Customer Feedback',
  '/analytics':  'Analytics & Reports',
};

const Navbar = () => {
  const { user } = useAuth();
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Fresh Mart';

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium text-gray-800">{user?.name}</p>
          <p className="text-xs text-gray-500">{user?.email}</p>
        </div>
        <Badge label={user?.role} color={user?.role} />
        <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
          {user?.name?.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
