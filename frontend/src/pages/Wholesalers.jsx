import React, { useState, useEffect } from 'react';
import { wholesalersAPI } from '../api/axios';
import api from '../api/axios';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import Badge from '../components/UI/Badge';

const Wholesalers = () => {
  const [wholesalers, setWholesalers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', contact_name: '', phone: '', whatsapp: '', email: '', address: '', is_active: true });
  const [editId, setEditId] = useState(null);

  const [products, setProducts] = useState([]);
  const [linkingProduct, setLinkingProduct] = useState(false);
  const [activeWholesaler, setActiveWholesaler] = useState(null);
  const [linkForm, setLinkForm] = useState({ product_id: '', unit_cost: '', min_order_qty: 10 });

  const fetchWholesalers = async () => {
    setLoading(true);
    try {
      const res = await wholesalersAPI.getAll(search ? { search } : {});
      setWholesalers(res.data.data);
    } catch {
      setWholesalers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchWholesalers, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    // Fetch all products for the link dropdown
    api.get('/api/products').then(res => setProducts(res.data.data)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await wholesalersAPI.update(editId, form);
      } else {
        await wholesalersAPI.create(form);
      }
      setShowModal(false);
      fetchWholesalers();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving wholesaler');
    }
  };

  const handleLinkProduct = async (e) => {
    e.preventDefault();
    if (!activeWholesaler) return;
    try {
      await wholesalersAPI.linkProduct(activeWholesaler.id, linkForm);
      setLinkingProduct(false);
      // Refresh the specific wholesaler details
      const detailRes = await wholesalersAPI.getOne(activeWholesaler.id);
      setActiveWholesaler(detailRes.data.data);
      fetchWholesalers(); // to update badges
    } catch(err) {
      alert(err.response?.data?.message || 'Error linking product');
    }
  };

  const unlinkProduct = async (pid) => {
    if (!window.confirm('Remove this product?')) return;
    try {
      await wholesalersAPI.unlinkProduct(activeWholesaler.id, pid);
      const detailRes = await wholesalersAPI.getOne(activeWholesaler.id);
      setActiveWholesaler(detailRes.data.data);
      fetchWholesalers();
    } catch(err) {
      alert('Error unlinking product');
    }
  };

  const openEdit = (w) => {
    setEditId(w.id);
    setForm({
      name: w.name, contact_name: w.contact_name || '', phone: w.phone,
      whatsapp: w.whatsapp, email: w.email || '', address: w.address || '',
      is_active: w.is_active
    });
    setShowModal(true);
  };

  const viewProducts = async (w) => {
    try {
      const res = await wholesalersAPI.getOne(w.id);
      setActiveWholesaler(res.data.data);
      setLinkForm({ product_id: '', unit_cost: '', min_order_qty: 10 });
    } catch {
      alert('Could not load products');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Wholesalers & Dealers</h1>
        <Button onClick={() => { setEditId(null); setForm({ name: '', contact_name: '', phone: '', whatsapp: '', email: '', address: '', is_active: true }); setShowModal(true); }}>
          + Add Wholesaler
        </Button>
      </div>

      <input
        type="text"
        placeholder="🔍 Search name or phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="input-field max-w-sm"
      />

      {loading ? (
         <div className="flex justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wholesalers.map(w => (
            <div key={w.id} className="card border shadow-sm flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-800 line-clamp-1">{w.name}</h3>
                  <p className="text-sm text-gray-500">{w.contact_name || 'No contact name'}</p>
                </div>
                <Badge label={w.is_active ? 'Active' : 'Inactive'} color={w.is_active ? 'active' : 'inactive'} />
              </div>
              
              <div className="text-sm text-gray-600 space-y-1 mb-4 flex-1">
                 <p>📞 {w.phone}</p>
                 <p className="flex items-center gap-1">💬 {w.whatsapp} <span onClick={() => navigator.clipboard.writeText(w.whatsapp)} className="cursor-pointer hover:bg-gray-200 px-1 rounded">📋</span></p>
                 {w.email && <p>✉️ {w.email}</p>}
                 {w.address && <p className="line-clamp-2">📍 {w.address}</p>}
              </div>

              <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-2">
                <Button size="sm" variant="secondary" onClick={() => viewProducts(w)}>View Products</Button>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(w)}>✏️ Edit</Button>
                </div>
              </div>
            </div>
          ))}
          {wholesalers.length === 0 && <p className="text-gray-500 col-span-3 text-center py-8">No wholesalers found.</p>}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editId ? "Edit Wholesaler" : "Add Wholesaler"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="label">Name *</label><input className="input-field" value={form.name} onChange={e=>setForm({...form, name:e.target.value})} required/></div>
            <div><label className="label">Contact Name</label><input className="input-field" value={form.contact_name} onChange={e=>setForm({...form, contact_name:e.target.value})}/></div>
            <div><label className="label">Phone *</label><input className="input-field" value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})} required/></div>
            <div><label className="label">WhatsApp *</label><input className="input-field" value={form.whatsapp} onChange={e=>setForm({...form, whatsapp:e.target.value})} required/></div>
            <div><label className="label">Email</label><input type="email" className="input-field" value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/></div>
            <div className="col-span-2"><label className="label">Address</label><textarea className="input-field" value={form.address} onChange={e=>setForm({...form, address:e.target.value})}/></div>
            <div className="col-span-2 flex items-center gap-2">
               <input type="checkbox" id="w_active" checked={form.is_active} onChange={e=>setForm({...form, is_active: e.target.checked})}/>
               <label htmlFor="w_active" className="text-sm font-medium text-gray-700">Is Active</label>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1">Save</Button>
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
          </div>
        </form>
      </Modal>

      {/* View Products Modal */}
      <Modal isOpen={!!activeWholesaler} onClose={() => setActiveWholesaler(null)} title={`Products for ${activeWholesaler?.name}`}>
        {activeWholesaler && (
           <div className="space-y-4">
             <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
                <div>
                   <p className="font-semibold text-gray-800 line-clamp-1">{activeWholesaler.name}</p>
                   <p className="text-xs text-gray-500 whitespace-nowrap">📞 {activeWholesaler.phone}</p>
                </div>
                <Button size="sm" onClick={() => setLinkingProduct(true)}>+ Link Product</Button>
             </div>

             {linkingProduct && (
                <form onSubmit={handleLinkProduct} className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 grid gap-3">
                  <h4 className="text-sm font-bold text-indigo-800">Add Product Link</h4>
                  <div>
                    <select className="input-field" required value={linkForm.product_id} onChange={e=>setLinkForm({...linkForm, product_id:e.target.value})}>
                       <option value="">Select Product...</option>
                       {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label text-xs">Unit Cost (₹) *</label>
                      <input type="number" step="0.01" className="input-field" required value={linkForm.unit_cost} onChange={e=>setLinkForm({...linkForm, unit_cost:e.target.value})}/>
                    </div>
                    <div>
                      <label className="label text-xs">Min Order Qty</label>
                      <input type="number" min="1" className="input-field" required value={linkForm.min_order_qty} onChange={e=>setLinkForm({...linkForm, min_order_qty:e.target.value})}/>
                    </div>
                  </div>
                  <div className="flex gap-2">
                     <Button size="sm" type="submit">Save Link</Button>
                     <Button size="sm" variant="ghost" onClick={() => setLinkingProduct(false)}>Cancel</Button>
                  </div>
                </form>
             )}

             <div className="max-h-60 overflow-y-auto mt-4 space-y-2">
                {activeWholesaler.WholesalerProducts?.map(wp => (
                   <div key={wp.product_id} className="flex justify-between items-center p-3 border rounded hover:bg-gray-50">
                      <div>
                         <p className="font-medium text-sm text-gray-800">{wp.Product?.name}</p>
                         <p className="text-xs text-gray-500">Unit Cost: ₹{parseFloat(wp.unit_cost||0).toFixed(2)} | Min Qty: {wp.min_order_qty}</p>
                      </div>
                      <Button size="sm" variant="danger" onClick={() => unlinkProduct(wp.product_id)}>🗑️</Button>
                   </div>
                ))}
                {!activeWholesaler.WholesalerProducts?.length && <p className="text-sm text-gray-500 text-center py-4">No linked products found.</p>}
             </div>
           </div>
        )}
      </Modal>

    </div>
  );
};

export default Wholesalers;
