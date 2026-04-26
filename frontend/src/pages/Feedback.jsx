// [PAGE] Feedback - star rating summary and paginated table
import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Table from '../components/UI/Table';

const StarRating = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <span key={s} className={s <= rating ? 'text-amber-400' : 'text-gray-200'}>★</span>
    ))}
  </div>
);

const Feedback = () => {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });

  const fetchFeedback = async (page = 1) => {
    setLoading(true);
    try {
      const [fbRes, statsRes] = await Promise.all([
        api.get(`/api/feedback?page=${page}&limit=20`),
        api.get('/api/feedback/stats'),
      ]);
      setFeedback(fbRes.data.data.feedback);
      setPagination(fbRes.data.data.pagination);
      setStats(statsRes.data.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFeedback(); }, []);

  const columns = [
    { key: 'customer', label: 'Customer', render: (v) => v ? <div><p className="font-medium text-sm">{v.name}</p><p className="text-xs text-gray-400">{v.phone}</p></div> : '—' },
    { key: 'rating', label: 'Rating', sortable: true, render: (v) => <StarRating rating={v} /> },
    { key: 'comment', label: 'Comment', render: (v) => <span className="text-sm text-gray-600">{v || '—'}</span> },
    { key: 'bill', label: 'Bill', render: (v) => v ? <span className="font-mono text-xs text-primary-600">{v.bill_number}</span> : '—' },
    { key: 'created_at', label: 'Date', sortable: true, render: (v) => new Date(v).toLocaleDateString('en-IN') },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Stats Summary */}
      {stats && (
        <div className="card">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="text-center">
              <p className="text-4xl font-bold text-amber-500">{stats.avg_rating}</p>
              <StarRating rating={Math.round(parseFloat(stats.avg_rating))} />
              <p className="text-xs text-gray-500 mt-1">{stats.total_count} reviews</p>
            </div>

            <div className="flex-1 min-w-48 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.rating_distribution[star] || 0;
                const pct = stats.total_count > 0 ? (count / stats.total_count) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-sm">
                    <span className="text-amber-400 w-4">{star}★</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2">
                      <div className="bg-amber-400 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-gray-500 text-xs w-6">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <Table
        columns={columns}
        data={feedback}
        loading={loading}
        emptyMessage="No feedback yet"
        pagination={pagination}
        onPageChange={fetchFeedback}
      />
    </div>
  );
};

export default Feedback;
