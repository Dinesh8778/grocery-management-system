import React, { useState, useEffect } from 'react';
import { alertsAPI } from '../api/axios';
import Table from '../components/UI/Table';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import { useNavigate } from 'react-router-dom';

const LowStockAlerts = () => {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertsAPI.getLowStock();
      setActiveAlerts(res.data.data);
    } catch {
      setActiveAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleResolve = async (id) => {
    if (!window.confirm('Mark this alert as manually resolved/restocked?')) return;
    try {
      await alertsAPI.resolve(id);
      fetchAlerts();
    } catch (e) {
      alert('Failed to resolve alert');
    }
  };

  const getRowClassName = (row) => {
    if (row.current_qty === 0) return 'bg-red-50 text-red-700';
    if (row.current_qty < row.threshold / 2) return 'bg-amber-50 text-amber-700';
    return 'bg-yellow-50 text-yellow-700';
  };

  const columns = [
    { key: 'product_name', label: 'Product', render: (v, row) => (
      <div className="cursor-pointer hover:underline font-medium" onClick={() => navigate('/inventory')}>
        {v}
        <div className="text-xs opacity-70">{row.Product?.sku}</div>
      </div>
    )},
    { key: 'category', label: 'Category', render: (_, row) => row.Product?.category || '—' },
    { key: 'current_qty', label: 'Stock', render: (v) => <span className="font-bold">{v}</span> },
    { key: 'threshold', label: 'Threshold', render: (v) => <span className="opacity-70">{v}</span> },
    { key: 'po_status', label: 'Order Status', render: (_, row) => {
       if (!row.PurchaseOrder) return <Badge label="No Order" color="default" />;
       return (
         <div className="flex flex-col">
           <Badge label={row.PurchaseOrder.status} color={row.PurchaseOrder.status === 'pending' ? 'warning' : 'success'} />
           <span className="text-xs opacity-70 mt-1">{row.PurchaseOrder.po_number}</span>
         </div>
       );
    }},
    { key: 'actions', label: 'Actions', render: (_, row) => (
      <div className="flex gap-2">
        <Button size="sm" onClick={() => navigate(`/purchase-orders?new=true&product=${row.product_id}`)}>Order</Button>
        <Button size="sm" variant="secondary" onClick={() => handleResolve(row.id)}>Resolve</Button>
      </div>
    )}
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">
          Low Stock Alerts 
          <span className="ml-3 bg-red-100 text-red-700 text-sm px-2.5 py-0.5 rounded-full">{activeAlerts.length} Active</span>
        </h1>
      </div>

      <div className="card shadow-sm border">
         <h2 className="text-lg font-semibold mb-4 text-gray-700">Active Unresolved Alerts</h2>
         <Table columns={columns} data={activeAlerts} loading={loading} emptyMessage="No active low stock alerts" rowClassName={getRowClassName} />
      </div>
    </div>
  );
};

export default LowStockAlerts;
