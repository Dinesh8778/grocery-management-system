-- ============================================================
-- Smart Grocery Management System - Database Schema
-- ============================================================

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'cashier', -- 'admin' | 'cashier'
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id                  SERIAL PRIMARY KEY,
  name                VARCHAR(150) NOT NULL,
  sku                 VARCHAR(60) UNIQUE NOT NULL,
  category            VARCHAR(80),
  price               NUMERIC(10,2) NOT NULL,
  cost_price          NUMERIC(10,2),
  tax_percent         NUMERIC(5,2) DEFAULT 0,
  stock_qty           INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 10,
  unit                VARCHAR(30) DEFAULT 'piece',
  is_active           BOOLEAN DEFAULT true,
  created_at          TIMESTAMP DEFAULT NOW()
);

-- CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  phone      VARCHAR(20) UNIQUE NOT NULL,  -- used for WhatsApp
  email      VARCHAR(150),
  address    TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- BILLS
CREATE TABLE IF NOT EXISTS bills (
  id             SERIAL PRIMARY KEY,
  bill_number    VARCHAR(40) UNIQUE NOT NULL,  -- e.g. BILL-20240501-0001
  customer_id    INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  cashier_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  subtotal       NUMERIC(10,2) NOT NULL,
  tax_amount     NUMERIC(10,2) DEFAULT 0,
  discount       NUMERIC(10,2) DEFAULT 0,
  total          NUMERIC(10,2) NOT NULL,
  payment_method VARCHAR(30) DEFAULT 'cash',
  status         VARCHAR(20) DEFAULT 'paid',  -- paid | refunded
  wa_sent        BOOLEAN DEFAULT false,
  pdf_path       VARCHAR(255),
  created_at     TIMESTAMP DEFAULT NOW()
);

-- BILL_ITEMS
CREATE TABLE IF NOT EXISTS bill_items (
  id           SERIAL PRIMARY KEY,
  bill_id      INTEGER NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  qty          INTEGER NOT NULL,
  unit_price   NUMERIC(10,2) NOT NULL,
  tax_percent  NUMERIC(5,2) DEFAULT 0,
  line_total   NUMERIC(10,2) NOT NULL
);

-- FEEDBACK
CREATE TABLE IF NOT EXISTS feedback (
  id          SERIAL PRIMARY KEY,
  bill_id     INTEGER REFERENCES bills(id) ON DELETE SET NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  rating      INTEGER CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bills_customer_id ON bills(customer_id);
CREATE INDEX IF NOT EXISTS idx_bills_cashier_id ON bills(cashier_id);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON bills(created_at);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_product_id ON bill_items(product_id);
CREATE INDEX IF NOT EXISTS idx_feedback_bill_id ON feedback(bill_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
