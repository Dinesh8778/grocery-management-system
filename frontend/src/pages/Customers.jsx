// [PAGE] Customers - list with bill history drawer
import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import Table from '../components/UI/Table';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import Badge from '../components/UI/Badge';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerBills, setCustomerBills] = useState([]);
  const [billsLoading, setBillsLoading] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setCustomers(res.data.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchCustomers, 300);
    return () => clearTimeout(t);
  }, [fetchCustomers]);

  const handleRowClick = async (customer) => {
    setSelectedCustomer(customer);
    setShowDrawer(true);
    setBillsLoading(true);
    try {
      const res = await api.get(`/api/customers/${customer.id}/bills`);
      setCustomerBills(res.data.data.bills);
    } catch {
      setCustomerBills([]);
    } finally {
      setBillsLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/api/customers', form);
      setShowAddModal(false);
      setForm({ name: '', phone: '', email: '', address: '' });
      fetchCustomers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add customer');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (v, row) => (
      <div>
        <p className="font-medium text-gray-800">{v}</p>
        <p className="text-xs text-gray-400">{row.email || '—'}</p>
      </div>
    )},
    { key: 'phone', label: 'Phone', render: (v) => <span className="font-mono text-sm">{v}</span> },
    { key: 'address', label: 'Address', render: (v) => <span className="text-gray-500 text-xs">{v ? v.substring(0, 40) + (v.length > 40 ? '...' : '') : '—'}</span> },
    { key: 'created_at', label: 'Joined', sortable: true, render: (v) => new Date(v).toLocaleDateString('en-IN') },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          placeholder="🔍 Search by name, phone, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field max-w-xs"
        />
        <Button onClick={() => { setForm({ name: '', phone: '', email: '', address: '' }); setFormError(''); setShowAddModal(true); }}>
          + Add Customer
        </Button>
      </div>

      <p className="text-sm text-gray-500">Click a row to view bill history</p>

      <Table columns={columns} data={customers} loading={loading} onRowClick={handleRowClick} emptyMessage="No customers found" />

      {/* Bill History Drawer */}
      {showDrawer && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowDrawer(false)} />
          <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedCustomer?.name}</h3>
                <p className="text-sm text-gray-500">{selectedCustomer?.phone}</p>
              </div>
              <button onClick={() => setShowDrawer(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400">✕</button>
            </div>

            <div className="p-5 flex-1">
              <h4 className="font-medium text-gray-700 mb-3">Bill History</h4>
              {billsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
                </div>
              ) : customerBills.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">No bills found</p>
              ) : (
                <div className="space-y-3">
                  {customerBills.map((bill) => (
                    <div key={bill.id} className="border border-gray-200 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm font-semibold text-primary-700">{bill.bill_number}</span>
                        <Badge label={bill.status} color={bill.status} />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">{new Date(bill.created_at).toLocaleDateString('en-IN')}</span>
                        <span className="font-bold text-gray-900">₹{parseFloat(bill.total).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <Badge label={bill.payment_method} color={bill.payment_method} />
                        {bill.wa_sent && <span className="text-xs text-green-600">📱 WA Sent</span>}
                      </div>
                      {bill.items && (
                        <div className="mt-2 text-xs text-gray-500">
                          {bill.items.slice(0, 3).map((item) => item.product_name).join(', ')}
                          {bill.items.length > 3 && ` +${bill.items.length - 3} more`}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Customer">
        <form onSubmit={handleAddCustomer} className="space-y-4">
          {formError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">{formError}</div>}
          <div>
            <label className="label">Name *</label>
            <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Phone * (for WhatsApp)</label>
            <input type="tel" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+919876543210" required />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input-field" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="flex gap-3">
            <Button type="submit" loading={saving} className="flex-1">Add Customer</Button>
            <Button type="button" variant="secondary" onClick={() => setShowAddModal(false)} className="flex-1">Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Customers;
