-- ORDERS (the confirmed sale record — replaces ad-hoc bill creation)
CREATE TABLE IF NOT EXISTS orders (
  id              SERIAL PRIMARY KEY,
  order_number    VARCHAR(50)  UNIQUE NOT NULL, -- TXN-YYYYMMDD-XXXX
  bill_id         INTEGER REFERENCES bills(id) ON DELETE SET NULL,
  cashier_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_id     INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  customer_phone  VARCHAR(20),
  customer_name   VARCHAR(100),
  subtotal        NUMERIC(10,2) NOT NULL,
  tax_amount      NUMERIC(10,2) DEFAULT 0,
  discount        NUMERIC(10,2) DEFAULT 0,
  total           NUMERIC(10,2) NOT NULL,
  amount_paid     NUMERIC(10,2),
  change_returned NUMERIC(10,2) DEFAULT 0,
  payment_method  VARCHAR(30)   DEFAULT 'cash',
  status          VARCHAR(20)   DEFAULT 'pending',
  -- status ENUM: pending | confirmed | completed | cancelled
  pdf_path        VARCHAR(255),
  wa_sent         BOOLEAN DEFAULT false,
  notes           TEXT,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ORDER_ITEMS (line items for each order)
CREATE TABLE IF NOT EXISTS order_items (
  id            SERIAL PRIMARY KEY,
  order_id      INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name  VARCHAR(150) NOT NULL,
  sku           VARCHAR(60),
  category      VARCHAR(80),
  qty           INTEGER NOT NULL,
  unit_price    NUMERIC(10,2) NOT NULL,
  tax_percent   NUMERIC(5,2) DEFAULT 0,
  line_total    NUMERIC(10,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status     ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_cashier    ON orders(cashier_id);
