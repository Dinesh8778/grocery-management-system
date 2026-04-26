// [UI] Badge - color-coded role/status badges
import React from 'react';

const colorMap = {
  admin:    'bg-purple-100 text-purple-800',
  cashier:  'bg-blue-100 text-blue-800',
  paid:     'bg-green-100 text-green-800',
  refunded: 'bg-red-100 text-red-800',
  active:   'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-600',
  low:      'bg-amber-100 text-amber-800',
  cash:     'bg-gray-100 text-gray-700',
  card:     'bg-blue-100 text-blue-700',
  upi:      'bg-indigo-100 text-indigo-700',
  default:  'bg-gray-100 text-gray-700',
};

const Badge = ({ label, color, className = '' }) => {
  const colorClass = colorMap[color] || colorMap[label?.toLowerCase()] || colorMap.default;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass} ${className}`}>
      {label}
    </span>
  );
};

export default Badge;
