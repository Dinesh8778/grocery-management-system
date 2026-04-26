// [API] Axios instance with JWT interceptor
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach Authorization header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: redirect to /login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

export const wholesalersAPI = {
  getAll:         (params) => api.get('/api/wholesalers', { params }),
  getOne:         (id)     => api.get(`/api/wholesalers/${id}`),
  create:         (data)   => api.post('/api/wholesalers', data),
  update:         (id, d)  => api.put(`/api/wholesalers/${id}`, d),
  remove:         (id)     => api.delete(`/api/wholesalers/${id}`),
  linkProduct:    (id, d)  => api.post(`/api/wholesalers/${id}/products`, d),
  unlinkProduct:  (id, pid)=> api.delete(`/api/wholesalers/${id}/products/${pid}`),
};

export const purchaseOrdersAPI = {
  getAll:        (params) => api.get('/api/purchase-orders', { params }),
  getOne:        (id)     => api.get(`/api/purchase-orders/${id}`),
  create:        (data)   => api.post('/api/purchase-orders', data),
  updateStatus:  (id, s)  => api.put(`/api/purchase-orders/${id}/status`, { status: s }),
  resendWA:      (id)     => api.post(`/api/purchase-orders/${id}/resend-wa`),
};

export const alertsAPI = {
  getLowStock:   ()  => api.get('/api/alerts/low-stock'),
  getSummary:    ()  => api.get('/api/alerts/summary'),
  resolve:       (id)=> api.post(`/api/alerts/${id}/resolve`),
};

export const ordersAPI = {
  preview: (data)    => api.post('/api/orders/preview', data),
  confirm: (data)    => api.post('/api/orders/confirm', data),
  getAll:  (params)  => api.get('/api/orders', { params }),
  list:    (params)  => api.get('/api/orders', { params }),
  getOne:  (id)      => api.get(`/api/orders/${id}`),
  cancel:  (id)      => api.put(`/api/orders/${id}/cancel`),
  resendWhatsApp: (id) => api.post(`/api/orders/${id}/resend-whatsapp`),
  pdfUrl:  (id)      => {
    const token = localStorage.getItem('token');
    return `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/orders/${id}/pdf?token=${token}`;
  }
};
