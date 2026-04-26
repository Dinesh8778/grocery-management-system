// [PAGE] Dashboard - admin overview with stats and charts
import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import SalesBarChart from '../components/Charts/SalesBarChart';
import TopProductsPieChart from '../components/Charts/TopProductsPieChart';
import Badge from '../components/UI/Badge';
import LowStockWidget from '../components/LowStockWidget';

const StatCard = ({ title, value, subtitle, icon, color }) => (
  <div className="card flex items-start gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await api.get('/api/analytics/dashboard');
        setMetrics(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard
          title="Today's Sales"
          value={`₹${(metrics?.today_sales || 0).toLocaleString('en-IN')}`}
          subtitle={`${metrics?.today_bills_count || 0} bills today`}
          icon="💰"
          color="bg-green-50"
        />
        <StatCard
          title="Bills Today"
          value={metrics?.today_bills_count || 0}
          subtitle={`Avg ₹${(metrics?.today_avg_bill || 0).toLocaleString('en-IN')}`}
          icon="🧾"
          color="bg-blue-50"
        />
        <StatCard
          title="Top Products"
          value={metrics?.top_products?.length || 0}
          subtitle="Top selling items"
          icon="🏆"
          color="bg-purple-50"
        />
        <StatCard
          title="Avg Rating"
          value={`${metrics?.avg_rating || '0.0'} ⭐`}
          subtitle={`${metrics?.total_feedback || 0} reviews`}
          icon="📊"
          color="bg-indigo-50"
        />
        <StatCard 
          title="Pending Orders" 
          value={metrics?.reorder_summary?.pending_orders || 0} 
          subtitle="Awaiting supplies"
          icon="⏳" 
          color="bg-amber-50" 
        />
        <StatCard 
          title="Low Stock" 
          value={metrics?.reorder_summary?.low_stock_count || 0} 
          subtitle="Products depleted"
          icon="⚠️" 
          color="bg-red-50" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-1">
          <LowStockWidget />
        </div>
        <div className="card lg:col-span-2">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Weekly Sales</h3>
          <SalesBarChart data={metrics?.weekly_sales || []} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="card lg:col-span-1">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Top Products</h3>
          <TopProductsPieChart data={metrics?.top_products || []} />
        </div>
      </div>

      {/* Monthly P&L */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <p className="text-sm text-green-600 font-medium">Monthly Revenue</p>
          <p className="text-2xl font-bold text-green-700 mt-1">₹{(metrics?.monthly_revenue || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="card bg-gradient-to-br from-red-50 to-rose-50 border-red-100">
          <p className="text-sm text-red-600 font-medium">Monthly Cost</p>
          <p className="text-2xl font-bold text-red-700 mt-1">₹{(metrics?.monthly_cost || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className={`card border ${metrics?.monthly_profit >= 0 ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100' : 'bg-gradient-to-br from-red-50 to-rose-50 border-red-100'}`}>
          <p className={`text-sm font-medium ${metrics?.monthly_profit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>Monthly Profit</p>
          <p className={`text-2xl font-bold mt-1 ${metrics?.monthly_profit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
            ₹{(metrics?.monthly_profit || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Low Stock Table */}
      {metrics?.low_stock_products?.length > 0 && (
        <div className="card">
          <h3 className="text-base font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span>⚠️</span> Low Stock Products
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr className="bg-amber-50">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-amber-700">Product</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-amber-700">Category</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-amber-700">Stock</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-amber-700">Threshold</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-amber-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {metrics.low_stock_products.map((p) => (
                  <tr key={p.id} className="bg-amber-50/30">
                    <td className="px-4 py-2 text-sm font-medium text-gray-800">{p.name}</td>
                    <td className="px-4 py-2 text-sm text-gray-600">{p.category}</td>
                    <td className="px-4 py-2 text-sm font-bold text-red-600">{p.stock_qty}</td>
                    <td className="px-4 py-2 text-sm text-gray-600">{p.low_stock_threshold}</td>
                    <td className="px-4 py-2"><Badge label="Low Stock" color="low" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
