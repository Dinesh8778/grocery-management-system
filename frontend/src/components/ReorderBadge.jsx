import React, { useState, useEffect } from 'react';
import { alertsAPI } from '../api/axios';

const ReorderBadge = () => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const fetchCount = () => {
      alertsAPI.getSummary()
        .then(r => setCount(r.data.data?.unresolved_alerts || 0))
        .catch(() => {});
    };

    fetchCount();
    // Refresh every 60 seconds
    const interval = setInterval(fetchCount, 60000);
    return () => clearInterval(interval);
  }, []);

  if (count === 0) return null;

  return (
    <span className="ml-auto bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
      {count > 9 ? '9+' : count}
    </span>
  );
};

export default ReorderBadge;
