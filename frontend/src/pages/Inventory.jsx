// [PAGE] Inventory - product management with add/edit/delete
import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import Table from '../components/UI/Table';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import Badge from '../components/UI/Badge';
import useAuth from '../hooks/useAuth';

const CATEGORIES = ['Dairy', 'Beverages', 'Grains', 'Snacks', 'Cleaning', 'Other'];

const emptyForm = { name: '', sku: '', category: '', price: '', cost_price: '', tax_percent: 0, stock_qty: 0, low_stock_threshold: 10, reorder_qty: 50, unit: 'piece' };

const Inventory = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/products${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setProducts(res.data.data);
    } catch {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const openAdd = () => { setEditProduct(null); setForm(emptyForm); setFormError(''); setShowModal(true); };
  const openEdit = (p) => {
    setEditProduct(p);
    setForm({ name: p.name, sku: p.sku, category: p.category || '', price: p.price, cost_price: p.cost_price || '', tax_percent: p.tax_percent || 0, stock_qty: p.stock_qty, low_stock_threshold: p.low_stock_threshold, reorder_qty: p.reorder_qty || 50, unit: p.unit || 'piece' });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await api.delete(`/api/products/${id}`);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editProduct) {
        await api.put(`/api/products/${editProduct.id}`, form);
      } else {
        await api.post('/api/products', form);
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Product', sortable: true, render: (v, row) => (
      <div>
        <p className="font-medium text-gray-800">{v}</p>
        <p className="text-xs text-gray-400">{row.sku}</p>
      </div>
    )},
    { key: 'category', label: 'Category', sortable: true, render: (v) => <Badge label={v} color="default" /> },
    { key: 'price', label: 'Price', sortable: true, render: (v) => `₹${parseFloat(v).toFixed(2)}` },
    { key: 'cost_price', label: 'Cost', render: (v) => v ? `₹${parseFloat(v).toFixed(2)}` : '—' },
    { key: 'stock_qty', label: 'Stock', sortable: true, render: (v, row) => (
      <span className={`font-semibold ${v <= row.low_stock_threshold ? 'text-amber-600' : 'text-green-600'}`}>
        {v} {v <= row.low_stock_threshold && '⚠️'}
      </span>
    )},
    { key: 'tax_percent', label: 'GST%', render: (v) => `${v}%` },
    { key: 'is_active', label: 'Status', render: (v) => <Badge label={v ? 'Active' : 'Inactive'} color={v ? 'active' : 'inactive'} /> },
    { key: 'actions', label: 'Actions', render: (_, row) => (
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️ Edit</Button>
        <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</Button>
      </div>
    )},
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          placeholder="🔍 Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field max-w-xs"
        />
        <Button onClick={openAdd}>+ Add Product</Button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{error}</div>}

      <Table columns={columns} data={products} loading={loading} emptyMessage="No products found" />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editProduct ? 'Edit Product' : 'Add Product'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{formError}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Product Name *</label>
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label">SKU *</label>
              <input className="input-field" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required disabled={!!editProduct} />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="">Select...</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Selling Price (₹) *</label>
              <input type="number" step="0.01" min="0" className="input-field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </div>
            <div>
              <label className="label">Cost Price (₹)</label>
              <input type="number" step="0.01" min="0" className="input-field" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} />
            </div>
            <div>
              <label className="label">GST %</label>
              <input type="number" step="0.01" min="0" max="100" className="input-field" value={form.tax_percent} onChange={(e) => setForm({ ...form, tax_percent: e.target.value })} />
            </div>
            <div>
              <label className="label">Unit</label>
              <input className="input-field" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="piece, kg, litre..." />
            </div>
            <div>
              <label className="label">Stock Qty</label>
              <input type="number" min="0" className="input-field" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} />
            </div>
            <div>
              <label className="label">Low Stock Threshold</label>
              <input type="number" min="0" className="input-field" value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} />
            </div>
            {user?.role === 'admin' && (
              <div>
                <label className="label">Auto-Reorder Qty</label>
                <input type="number" min="0" className="input-field" value={form.reorder_qty} onChange={(e) => setForm({ ...form, reorder_qty: e.target.value })} />
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} className="flex-1">{editProduct ? 'Update' : 'Create'} Product</Button>
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Inventory;
