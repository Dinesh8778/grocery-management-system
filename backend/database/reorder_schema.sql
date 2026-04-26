-- WHOLESALERS (dealer directory)
CREATE TABLE IF NOT EXISTS wholesalers (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  contact_name  VARCHAR(100),
  phone         VARCHAR(20) NOT NULL,
  whatsapp      VARCHAR(20) NOT NULL,
  email         VARCHAR(150),
  address       TEXT,
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- WHOLESALER_PRODUCTS (which dealer supplies which product)
CREATE TABLE IF NOT EXISTS wholesaler_products (
  id              SERIAL PRIMARY KEY,
  wholesaler_id   INTEGER NOT NULL REFERENCES wholesalers(id) ON DELETE CASCADE,
  product_id      INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  unit_cost       NUMERIC(10,2),
  min_order_qty   INTEGER DEFAULT 10,
  lead_days       INTEGER DEFAULT 2,
  UNIQUE(wholesaler_id, product_id)
);

-- PURCHASE_ORDERS (reorder requests sent to dealers)
CREATE TABLE IF NOT EXISTS purchase_orders (
  id              SERIAL PRIMARY KEY,
  po_number       VARCHAR(50) UNIQUE NOT NULL, -- PO-YYYYMMDD-XXXX
  wholesaler_id   INTEGER NOT NULL REFERENCES wholesalers(id),
  product_id      INTEGER NOT NULL REFERENCES products(id),
  product_name    VARCHAR(150) NOT NULL,
  ordered_qty     INTEGER NOT NULL,
  unit_cost       NUMERIC(10,2),
  total_cost      NUMERIC(10,2),
  status          VARCHAR(20) DEFAULT 'pending',
  -- status values: pending | confirmed | delivered | cancelled
  wa_sent         BOOLEAN DEFAULT false,
  wa_sent_at      TIMESTAMP,
  confirmed_at    TIMESTAMP,
  delivered_at    TIMESTAMP,
  notes           TEXT,
  created_by      INTEGER REFERENCES users(id),
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- LOW_STOCK_ALERTS (log of all alerts triggered)
CREATE TABLE IF NOT EXISTS low_stock_alerts (
  id              SERIAL PRIMARY KEY,
  product_id      INTEGER NOT NULL REFERENCES products(id),
  product_name    VARCHAR(150) NOT NULL,
  current_qty     INTEGER NOT NULL,
  threshold       INTEGER NOT NULL,
  is_resolved     BOOLEAN DEFAULT false,
  resolved_at     TIMESTAMP,
  po_id           INTEGER REFERENCES purchase_orders(id),
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Add this column to existing products table:
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS reorder_qty INTEGER DEFAULT 20;
