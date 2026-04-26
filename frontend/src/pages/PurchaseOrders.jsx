import React, { useState, useEffect } from 'react';
import { purchaseOrdersAPI, wholesalersAPI } from '../api/axios';
import api from '../api/axios';
import Table from '../components/UI/Table';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import Modal from '../components/UI/Modal';
import { useLocation } from 'react-router-dom';

const PurchaseOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ product_id: '', wholesaler_id: '', ordered_qty: '' });
  
  const [products, setProducts] = useState([]);
  const [wholesalers, setWholesalers] = useState([]);
  
  const location = useLocation();

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await purchaseOrdersAPI.getAll(filter ? { status: filter } : {});
      setOrders(res.data.data?.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filter]);

  useEffect(() => {
    const fetchSelectData = async () => {
      try {
        const [pwRes, hwRes] = await Promise.all([
          api.get('/api/products'),
          wholesalersAPI.getAll()
        ]);
        setProducts(pwRes.data.data);
        setWholesalers(hwRes.data.data);
      } catch (e) {
        console.error('Failed to load selection data');
      }
    };
    fetchSelectData();

    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('new') === 'true') {
      const pId = searchParams.get('product');
      setForm(prev => ({ ...prev, product_id: pId || '' }));
      setShowModal(true);
    }
  }, [location.search]);

  const updateStatus = async (id, status) => {
    if (status === 'delivered') {
      if (!window.confirm('Marking this delivered will add the ordered quantity to current stock. Confirm?')) return;
    }
    try {
      await purchaseOrdersAPI.updateStatus(id, status);
      fetchOrders();
    } catch(err) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await purchaseOrdersAPI.create(form);
      setShowModal(false);
      fetchOrders();
    } catch(err) {
      alert(err.response?.data?.message || 'Error creating order');
    } finally {
      setCreating(false);
    }
  };

  const resendWA = async (id) => {
    try {
      await purchaseOrdersAPI.resendWA(id);
      alert('WhatsApp resent (check mock logs)');
      fetchOrders();
    } catch(e) {
      alert('Failed to resend');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return <Badge label="Pending" className="bg-amber-100 text-amber-800" />;
      case 'confirmed': return <Badge label="Confirmed" className="bg-blue-100 text-blue-800" />;
      case 'delivered': return <Badge label="Delivered" className="bg-green-100 text-green-800" />;
      case 'cancelled': return <Badge label="Cancelled" className="bg-red-100 text-red-800" />;
      default: return <Badge label={status} />;
    }
  };

  const columns = [
    { key: 'po_number', label: 'PO Number', render: (v) => <span className="font-mono text-sm">{v}</span> },
    { key: 'product_name', label: 'Product', render: (v, row) => (
      <div>
        <p className="font-medium text-gray-800">{v}</p>
        <p className="text-xs text-gray-400">{row.Product?.sku}</p>
      </div>
    )},
    { key: 'wholesaler', label: 'Wholesaler', render: (_, row) => (
      <div>
        <p className="font-medium text-gray-700">{row.Wholesaler?.name}</p>
        <p className="text-xs text-gray-400 font-mono">{row.Wholesaler?.whatsapp}</p>
      </div>
    )},
    { key: 'ordered_qty', label: 'Qty', render: (v) => <span className="font-bold text-gray-700">{v}</span> },
    { key: 'total_cost', label: 'Total', render: (v) => `₹${parseFloat(v||0).toFixed(2)}` },
    { key: 'status', label: 'Status', render: (v) => getStatusBadge(v) },
    { key: 'actions', label: 'Actions', render: (_, row) => (
      <div className="flex flex-wrap gap-2">
        {row.status === 'pending' && (
          <>
            <Button size="sm" onClick={() => updateStatus(row.id, 'confirmed')}>Confirm</Button>
            <Button size="sm" variant="secondary" onClick={() => resendWA(row.id)}>Resend WA</Button>
            <Button size="sm" variant="danger" onClick={() => updateStatus(row.id, 'cancelled')}>Cancel</Button>
          </>
        )}
        {row.status === 'confirmed' && (
          <>
            <Button size="sm" onClick={() => updateStatus(row.id, 'delivered')} className="bg-green-600 hover:bg-green-700">Mark Delivered</Button>
            <Button size="sm" variant="danger" onClick={() => updateStatus(row.id, 'cancelled')}>Cancel</Button>
          </>
        )}
      </div>
    )}
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Purchase Orders</h1>
        <Button onClick={() => { setForm({ product_id: '', wholesaler_id: '', ordered_qty: '' }); setShowModal(true); }}>+ New Order</Button>
      </div>

      <div className="flex gap-2 mb-4">
        {['', 'pending', 'confirmed', 'delivered', 'cancelled'].map(tab => (
          <button 
            key={tab} 
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${filter === tab ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}
            onClick={() => setFilter(tab)}
          >
            {tab === '' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="card shadow-sm border">
         <Table columns={columns} data={orders} loading={loading} emptyMessage="No purchase orders found" />
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Manual Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Product</label>
            <select className="input-field" value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})} required>
              <option value="">Select product...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Wholesaler</label>
            <select className="input-field" value={form.wholesaler_id} onChange={e => setForm({...form, wholesaler_id: e.target.value})} required>
              <option value="">Select wholesaler...</option>
              {wholesalers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" className="input-field" value={form.ordered_qty} onChange={e => setForm({...form, ordered_qty: e.target.value})} placeholder="e.g. 50" required min="1"/>
          </div>
          <div className="flex gap-3 pt-4">
             <Button type="submit" loading={creating} className="flex-1">Create Order</Button>
             <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PurchaseOrders;
