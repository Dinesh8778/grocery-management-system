import React from 'react';

const STATUS_STYLES = {
  pending:   'bg-amber-100  text-amber-800',
  confirmed: 'bg-blue-100   text-blue-800',
  completed: 'bg-green-100  text-green-800',
  cancelled: 'bg-red-100    text-red-800',
};

const OrderStatusBadge = ({ status }) => (
  <span className={`inline-block text-xs font-medium px-2.5 py-0.5
                    rounded-full ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
    {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending'}
  </span>
);

export default OrderStatusBadge;
