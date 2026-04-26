import React, { useState, useEffect } from 'react';
import { alertsAPI } from '../api/axios';

const LowStockWidget = () => {
  const [alerts, setAlerts] = useState([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    alertsAPI.getLowStock()
      .then(r => {
        setAlerts(r.data.data || []);
        setCount(r.data.data?.length || 0);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="bg-white rounded-xl border p-4 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold text-gray-800">Low stock alerts</h3>
        <span className="bg-red-100 text-red-700 text-xs font-medium px-2 py-0.5 rounded-full">
          {count} items
        </span>
      </div>

      {alerts.length === 0 ? (
        <p className="text-sm text-gray-500 py-4 text-center">No low stock items</p>
      ) : (
        alerts.slice(0, 5).map(alert => (
          <div key={alert.id} className="flex items-center justify-between py-2 border-b last:border-0">
            <div>
              <p className="text-sm font-medium text-gray-800">{alert.product_name}</p>
              <p className="text-xs text-gray-500">{alert.current_qty} left / threshold {alert.threshold}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full transition-all duration-300"
                     style={{ width: `${Math.min(100, (alert.current_qty/alert.threshold)*100)}%` }}/>
              </div>
              <span className="text-xs font-mono text-red-600">
                {alert.current_qty}
              </span>
            </div>
          </div>
        ))
      )}

      {count > 0 && (
        <a href="/low-stock-alerts"
           className="block text-center text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline mt-3">
          View all alerts →
        </a>
      )}
    </div>
  );
};

export default LowStockWidget;
