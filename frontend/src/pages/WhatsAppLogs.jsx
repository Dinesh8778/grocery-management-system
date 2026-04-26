import React, { useState, useEffect } from 'react';
import { ordersAPI } from '../api/axios';

const WhatsAppLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resendingId, setResendingId] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await ordersAPI.list();
      setLogs(res.data.data.orders);
    } catch (err) {
      console.error('Failed to fetch whatsapp logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleResend = async (orderId) => {
    setResendingId(orderId);
    try {
      const res = await ordersAPI.resendWhatsApp(orderId);
      alert('Success: ' + res.data.message);
      fetchLogs(); // Reload fresh status
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resend');
    } finally {
      setResendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">WhatsApp Delivery Logs</h1>
          <p className="text-sm text-gray-500 mt-1">Track the statuses of invoice attachments sent to customers</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Order / Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-6 text-gray-400">Loading tracking history...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-6 text-gray-400">No checkout data found.</td></tr>
              ) : logs.map(order => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{order.order_number}</div>
                    <div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString('en-IN')}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{order.customer_name || 'Walk-in'}</div>
                    <div className="text-xs text-gray-500">{order.customer_phone || 'No phone'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ₹{parseFloat(order.total).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      order.whatsapp_status === 'sent' ? 'bg-green-100 text-green-800' :
                      order.whatsapp_status === 'failed' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {order.whatsapp_status ? order.whatsapp_status.toUpperCase() : 'PENDING'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                    {order.customer_phone ? (
                       <button 
                         onClick={() => handleResend(order.id)}
                         disabled={resendingId === order.id}
                         className={`text-indigo-600 hover:text-indigo-900 font-bold ${resendingId === order.id ? 'opacity-50' : ''}`}
                       >
                         {resendingId === order.id ? 'Sending...' : 'Resend PDF'}
                       </button>
                    ) : (
                      <span className="text-gray-400 text-xs">No Phone</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppLogs;
