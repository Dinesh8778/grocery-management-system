// [PAGE] Analytics - sales reports with date range filter
import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import SalesBarChart from '../components/Charts/SalesBarChart';
import TopProductsPieChart from '../components/Charts/TopProductsPieChart';
import Button from '../components/UI/Button';

const RANGES = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
];

const Analytics = () => {
  const [range, setRange] = useState('week');
  const [dashboard, setDashboard] = useState(null);
  const [salesReport, setSalesReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, salesRes] = await Promise.all([
        api.get('/api/analytics/dashboard'),
        api.get(`/api/analytics/sales?range=${range}`),
      ]);
      setDashboard(dashRes.data.data);
      setSalesReport(salesRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [range]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (error) {
    return <div className="p-6"><div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">{error}</div></div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Range Filter */}
      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Button
            key={r.value}
            variant={range === r.value ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setRange(r.value)}
          >
            {r.label}
          </Button>
        ))}
      </div>

      {/* Sales Report Summary */}
      {salesReport && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card text-center">
            <p className="text-sm text-gray-500">Total Revenue</p>
            <p className="text-2xl font-bold text-primary-700 mt-1">₹{salesReport.total_revenue.toLocaleString('en-IN')}</p>
            <p className="text-xs text-gray-400 mt-1">{salesReport.start_date} → {salesReport.end_date}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Total Bills</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{salesReport.total_bills}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Avg Bill Value</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">₹{salesReport.avg_bill.toLocaleString('en-IN')}</p>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Daily Sales Trend</h3>
          <SalesBarChart data={dashboard?.weekly_sales || []} />
        </div>
        <div className="card">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Top 5 Products</h3>
          <TopProductsPieChart data={dashboard?.top_products || []} />
        </div>
      </div>

      {/* Monthly P&L */}
      <div className="card">
        <h3 className="text-base font-semibold text-gray-800 mb-4">Monthly Profit & Loss</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-xl">
            <p className="text-sm text-green-600">Revenue</p>
            <p className="text-xl font-bold text-green-700 mt-1">₹{(dashboard?.monthly_revenue || 0).toLocaleString('en-IN')}</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-xl">
            <p className="text-sm text-red-600">Cost</p>
            <p className="text-xl font-bold text-red-700 mt-1">₹{(dashboard?.monthly_cost || 0).toLocaleString('en-IN')}</p>
          </div>
          <div className={`text-center p-4 rounded-xl ${dashboard?.monthly_profit >= 0 ? 'bg-blue-50' : 'bg-red-50'}`}>
            <p className={`text-sm ${dashboard?.monthly_profit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>Profit</p>
            <p className={`text-xl font-bold mt-1 ${dashboard?.monthly_profit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
              ₹{(dashboard?.monthly_profit || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      {dashboard?.top_products?.length > 0 && (
        <div className="card">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Top Products by Sales</h3>
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">#</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Product</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Units Sold</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dashboard.top_products.map((p, idx) => (
                <tr key={p.product_id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                  <td className="px-4 py-2 text-sm font-medium text-gray-800">{p.product_name}</td>
                  <td className="px-4 py-2 text-sm text-gray-700">{p.total_qty}</td>
                  <td className="px-4 py-2 text-sm font-semibold text-primary-700">₹{p.total_revenue.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Analytics;
