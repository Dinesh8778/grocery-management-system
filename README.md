# Smart Web-Based Grocery Management System

A full-stack MVP for managing a grocery store with POS billing, WhatsApp notifications, customer feedback, and analytics.

## Overview

This system provides a complete grocery store management solution built with React 18 + Vite on the frontend and Node.js 20 + Express 4 + Sequelize on the backend, backed by PostgreSQL. It supports two roles — **Admin** and **Cashier** — with JWT-based authentication.

The system handles the full billing lifecycle: product search → cart → bill generation → PDF invoice → WhatsApp notification → customer feedback collection. Analytics dashboards give admins real-time visibility into sales, inventory, and customer satisfaction.

---

## Features

- **Authentication**: JWT-based login with role-based access (admin / cashier)
- **POS Billing**: Product search, cart management, tax calculation, discount support
- **PDF Invoices**: Auto-generated branded invoices using PDFKit
- **WhatsApp Integration**: Mock (dev) and live (prod) WhatsApp Cloud API support
- **Customer Feedback**: Star ratings with distribution analytics
- **Inventory Management**: Full CRUD with low-stock alerts
- **Analytics Dashboard**: Weekly sales charts, top products, profit/loss
- **Customer Management**: Bill history per customer with side drawer

---

## Prerequisites

- Node.js 20+
- PostgreSQL 14+
- npm or yarn
- Docker + Docker Compose (for containerized setup)

---

## Local Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd grocery-management-system

# 2. Backend setup
cd backend
cp .env.example .env
# Edit .env with your DB credentials and JWT secret
npm install

# 3. Create PostgreSQL database
psql -U postgres -c "CREATE DATABASE grocery_db;"
psql -U postgres -d grocery_db -f database/schema.sql

# 4. Seed the database (hashes passwords correctly)
node scripts/seed.js

# 5. Start backend
npm run dev
# API running at http://localhost:5000

# 6. Frontend setup (new terminal)
cd ../frontend
npm install

# 7. Create frontend env
echo "VITE_API_URL=http://localhost:5000" > .env

# 8. Start frontend
npm run dev
# App running at http://localhost:3000
```

---

## Docker Setup (Single Command)

```bash
docker-compose up --build
```

Services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- PostgreSQL: localhost:5432

To seed data after Docker startup:
```bash
docker exec grocery_backend node scripts/seed.js
```

---

## Default Login Credentials

| Role    | Email                | Password    |
|---------|----------------------|-------------|
| Admin   | admin@store.com      | admin123    |
| Cashier | cashier@store.com    | cashier123  |

---

## API Endpoint Reference

| Method | Endpoint                        | Auth     | Description                    |
|--------|---------------------------------|----------|--------------------------------|
| POST   | /api/auth/login                 | Public   | Login, returns JWT             |
| GET    | /api/auth/me                    | Any      | Current user info              |
| GET    | /api/products                   | Any      | List products (?search, ?low_stock) |
| POST   | /api/products                   | Admin    | Create product                 |
| PUT    | /api/products/:id               | Admin    | Update product                 |
| DELETE | /api/products/:id               | Admin    | Soft delete product            |
| GET    | /api/bills                      | Any      | List bills (paginated)         |
| POST   | /api/bills                      | Any      | Create bill (POS)              |
| GET    | /api/bills/:id/pdf              | Any      | Download invoice PDF           |
| GET    | /api/customers                  | Any      | List customers                 |
| POST   | /api/customers                  | Any      | Create customer                |
| GET    | /api/customers/:id/bills        | Any      | Customer bill history          |
| GET    | /api/feedback                   | Admin    | List all feedback              |
| POST   | /api/feedback                   | Public   | Submit feedback                |
| GET    | /api/feedback/stats             | Any      | Rating stats                   |
| POST   | /api/whatsapp/send-bill         | Any      | Send bill via WhatsApp         |
| POST   | /api/whatsapp/send-feedback     | Any      | Send feedback request          |
| GET    | /api/whatsapp/logs              | Admin    | View mock WA logs              |
| GET    | /api/analytics/dashboard        | Admin    | Full dashboard metrics         |
| GET    | /api/analytics/sales            | Admin    | Sales report (?range=week/month) |

---

## API Examples

### POST /api/auth/login
```json
// Request
{ "email": "admin@store.com", "password": "admin123" }

// Response 200
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Admin User", "email": "admin@store.com", "role": "admin" }
  }
}
```

### POST /api/bills
```json
// Request
{
  "items": [
    { "product_id": 1, "qty": 2 },
    { "product_id": 5, "qty": 1 }
  ],
  "customer_phone": "+919876543210",
  "customer_name": "Priya Sharma",
  "payment_method": "upi",
  "discount": 10
}

// Response 201
{
  "success": true,
  "data": {
    "bill_id": 4,
    "bill_number": "BILL-20260425-0001",
    "subtotal": 205.00,
    "tax_amount": 16.90,
    "discount": 10,
    "total": 211.90,
    "payment_method": "upi",
    "customer": { "id": 1, "name": "Priya Sharma", "phone": "+919876543210" }
  }
}
```

### GET /api/analytics/dashboard
```json
// Response 200
{
  "success": true,
  "data": {
    "today_sales": 1250.50,
    "today_bills_count": 8,
    "today_avg_bill": 156.31,
    "weekly_sales": [
      { "date": "2026-04-19", "label": "Sun, 19 Apr", "total": 3200.00, "count": 18 }
    ],
    "top_products": [
      { "product_id": 1, "product_name": "Milk 1L", "total_qty": 45, "total_revenue": 2887.50 }
    ],
    "low_stock_products": [...],
    "avg_rating": "4.2",
    "monthly_revenue": 48500.00,
    "monthly_cost": 35200.00,
    "monthly_profit": 13300.00
  }
}
```

---

## Project Structure

```
grocery-management-system/
├── backend/
│   ├── src/
│   │   ├── config/       # DB connection, env loader
│   │   ├── controllers/  # Route handlers (auth, products, bills, etc.)
│   │   ├── middleware/   # JWT auth, role check
│   │   ├── models/       # Sequelize models + associations
│   │   ├── routes/       # Express routers
│   │   ├── services/     # PDF, WhatsApp, Analytics logic
│   │   └── utils/        # Response helper
│   ├── database/         # schema.sql + seed.sql
│   ├── scripts/          # seed.js (Node seeder with bcrypt)
│   ├── tests/            # Jest + supertest tests
│   └── uploads/invoices/ # Generated PDF invoices
└── frontend/
    └── src/
        ├── api/          # Axios instance with JWT interceptor
        ├── components/   # Layout, UI, Charts
        ├── context/      # AuthContext
        ├── hooks/        # useAuth
        └── pages/        # Login, Dashboard, Billing, Inventory, etc.
```

---

## WhatsApp Mock vs Live Mode

### Mock Mode (default, WA_MODE=mock)
- Logs full payload to console with `[WA-MOCK]` prefix
- Appends to `backend/mock_wa_log.json`
- Returns `{ success: true, mock: true, message_id: "mock_..." }`
- View logs at: `GET /api/whatsapp/logs` (admin only)

### Live Mode (WA_MODE=live)
Set these env vars:
```
WA_MODE=live
WA_PHONE_NUMBER_ID=your_phone_number_id
WA_ACCESS_TOKEN=your_whatsapp_access_token
WA_FEEDBACK_BASE_URL=https://yourdomain.com/feedback
```
Uses WhatsApp Cloud API v18.0 with template messages:
- `bill_notification` — sends bill number, total, PDF link
- `feedback_request` — sends feedback URL with bill ID

---

## UML Use Case Summary

**Actors:** Admin, Cashier, Customer (passive)

**Admin use cases:**
- Manage Products (CRUD, low stock alerts)
- View Analytics (sales, profit/loss, top products)
- View Customer Feedback (ratings, comments)
- Manage Customers (view, add, bill history)
- View WhatsApp Logs

**Cashier use cases:**
- Create Bill (search products, add to cart, checkout)
- Search Products (by name/SKU/category)
- Add Customer (phone + name for WhatsApp)

**System use cases:**
- Generate PDF Invoice (async, PDFKit)
- Send WhatsApp Notification (async, mock/live)
- Deduct Stock (atomic Sequelize transaction)

---

## Data Flow — Bill Creation

```
Cashier searches product → adds to cart → enters customer phone
→ POST /api/bills { items[], customer_phone, payment_method }
→ authMiddleware validates JWT
→ billController validates stock availability
→ Sequelize transaction:
    INSERT bill + bill_items
    UPDATE product stock (atomic decrement)
→ Response: { bill_id, bill_number, total, pdf_url }
→ setImmediate (async, non-blocking):
    pdfService.generateInvoice() → saves PDF
    whatsappService.sendBillMessage() → mock/live WA
    whatsappService.sendFeedbackRequest() → 1s delay
→ Frontend shows success modal with Download PDF + Send WhatsApp buttons
```

---

## Screenshots

> Add screenshots here after running the application.

- [ ] Login page
- [ ] Dashboard with charts
- [ ] POS Billing screen
- [ ] Inventory management
- [ ] Customer list with bill history drawer
- [ ] Feedback ratings
- [ ] Analytics page
