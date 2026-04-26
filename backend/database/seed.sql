-- ============================================================
-- Smart Grocery Management System - Seed Data
-- Passwords hashed with bcrypt saltRounds=10
-- admin123 → $2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- cashier123 → $2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- NOTE: Run `node scripts/hashPasswords.js` to generate real hashes
-- ============================================================

-- USERS (2 users: 1 admin, 1 cashier)
INSERT INTO users (name, email, password_hash, role, is_active) VALUES
  ('Admin User',    'admin@store.com',   '$2b$10$rQnuz9RKZP3mG5xK8vHnOeN1LmKpQwXyZaB7cD4eF6gH8iJ0kL2mN', 'admin',   true),
  ('Cashier Rahul', 'cashier@store.com', '$2b$10$rQnuz9RKZP3mG5xK8vHnOeN1LmKpQwXyZaB7cD4eF6gH8iJ0kL2mN', 'cashier', true)
ON CONFLICT (email) DO NOTHING;

-- PRODUCTS (15 items across 5 categories with Indian pricing)
INSERT INTO products (name, sku, category, price, cost_price, tax_percent, stock_qty, low_stock_threshold, unit) VALUES
  -- Dairy (5% GST)
  ('Milk 1L',          'DAIRY-001', 'Dairy',     55.00,  42.00, 5.00,  50, 10, 'litre'),
  ('Butter 500g',      'DAIRY-002', 'Dairy',    220.00, 175.00, 5.00,  30, 8,  'pack'),
  ('Paneer 200g',      'DAIRY-003', 'Dairy',     80.00,  60.00, 5.00,   7, 10, 'pack'),  -- LOW STOCK
  ('Curd 400g',        'DAIRY-004', 'Dairy',     45.00,  32.00, 5.00,  40, 10, 'pack'),

  -- Beverages (12% GST)
  ('Mango Juice 1L',   'BEV-001',   'Beverages', 95.00,  68.00, 12.00, 25, 10, 'bottle'),
  ('Water 1L',         'BEV-002',   'Beverages', 20.00,  12.00, 12.00, 80, 15, 'bottle'),
  ('Tea 250g',         'BEV-003',   'Beverages',130.00,  95.00, 12.00,  5, 10, 'pack'),  -- LOW STOCK

  -- Grains (5% GST)
  ('Rice 5kg',         'GRAIN-001', 'Grains',   320.00, 260.00, 5.00,  20, 8,  'bag'),
  ('Wheat Flour 5kg',  'GRAIN-002', 'Grains',   280.00, 220.00, 5.00,  18, 8,  'bag'),
  ('Poha 500g',        'GRAIN-003', 'Grains',    65.00,  48.00, 5.00,  35, 10, 'pack'),

  -- Snacks (12% GST)
  ('Biscuits 200g',    'SNACK-001', 'Snacks',    35.00,  22.00, 12.00, 60, 15, 'pack'),
  ('Chips 150g',       'SNACK-002', 'Snacks',    20.00,  12.00, 12.00,  8, 10, 'pack'),  -- LOW STOCK
  ('Namkeen 400g',     'SNACK-003', 'Snacks',    75.00,  52.00, 12.00, 45, 10, 'pack'),

  -- Cleaning (18% GST)
  ('Dish Soap 500ml',  'CLEAN-001', 'Cleaning',  85.00,  58.00, 18.00, 30, 8,  'bottle'),
  ('Detergent 1kg',    'CLEAN-002', 'Cleaning', 175.00, 130.00, 18.00, 22, 8,  'pack')
ON CONFLICT (sku) DO NOTHING;

-- CUSTOMERS (5 customers with Indian mobile numbers)
INSERT INTO customers (name, phone, email, address) VALUES
  ('Priya Sharma',   '+919876543210', 'priya.sharma@email.com',   '12 MG Road, Bangalore, Karnataka 560001'),
  ('Rahul Verma',    '+919845123456', 'rahul.verma@email.com',    '45 Nehru Street, Chennai, Tamil Nadu 600001'),
  ('Anita Patel',    '+919712345678', 'anita.patel@email.com',    '78 Gandhi Nagar, Ahmedabad, Gujarat 380001'),
  ('Suresh Kumar',   '+919654321098', 'suresh.kumar@email.com',   '23 Lal Bagh, Lucknow, Uttar Pradesh 226001'),
  ('Meena Reddy',    '+919567890123', 'meena.reddy@email.com',    '56 Banjara Hills, Hyderabad, Telangana 500034')
ON CONFLICT (phone) DO NOTHING;

-- BILLS (3 sample bills)
INSERT INTO bills (bill_number, customer_id, cashier_id, subtotal, tax_amount, discount, total, payment_method, status, wa_sent) VALUES
  ('BILL-20260420-0001', 1, 1, 375.00, 22.50, 0.00,   397.50, 'cash', 'paid', true),
  ('BILL-20260421-0001', 2, 2, 520.00, 41.60, 20.00,  541.60, 'upi',  'paid', true),
  ('BILL-20260422-0001', 3, 2, 215.00, 15.05, 0.00,   230.05, 'card', 'paid', false)
ON CONFLICT (bill_number) DO NOTHING;

-- BILL_ITEMS (items for the 3 bills)
-- Bill 1: Milk + Butter + Rice
INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 2, p.price, p.tax_percent, (2 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260420-0001' AND p.sku = 'DAIRY-001'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 1, p.price, p.tax_percent, (1 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260420-0001' AND p.sku = 'DAIRY-002'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 1, p.price, p.tax_percent, (1 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260420-0001' AND p.sku = 'GRAIN-001'
ON CONFLICT DO NOTHING;

-- Bill 2: Mango Juice + Wheat Flour + Biscuits + Detergent
INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 2, p.price, p.tax_percent, (2 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260421-0001' AND p.sku = 'BEV-001'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 1, p.price, p.tax_percent, (1 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260421-0001' AND p.sku = 'GRAIN-002'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 3, p.price, p.tax_percent, (3 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260421-0001' AND p.sku = 'SNACK-001'
ON CONFLICT DO NOTHING;

-- Bill 3: Curd + Chips + Dish Soap
INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 2, p.price, p.tax_percent, (2 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260422-0001' AND p.sku = 'DAIRY-004'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 2, p.price, p.tax_percent, (2 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260422-0001' AND p.sku = 'SNACK-002'
ON CONFLICT DO NOTHING;

INSERT INTO bill_items (bill_id, product_id, product_name, qty, unit_price, tax_percent, line_total)
SELECT b.id, p.id, p.name, 1, p.price, p.tax_percent, (1 * p.price * (1 + p.tax_percent/100))
FROM bills b, products p
WHERE b.bill_number = 'BILL-20260422-0001' AND p.sku = 'CLEAN-001'
ON CONFLICT DO NOTHING;

-- FEEDBACK (3 entries)
INSERT INTO feedback (bill_id, customer_id, rating, comment)
SELECT b.id, b.customer_id, 5, 'Excellent service! Very fresh products and quick billing.'
FROM bills b WHERE b.bill_number = 'BILL-20260420-0001'
ON CONFLICT DO NOTHING;

INSERT INTO feedback (bill_id, customer_id, rating, comment)
SELECT b.id, b.customer_id, 4, 'Good experience overall. Would appreciate more variety in beverages.'
FROM bills b WHERE b.bill_number = 'BILL-20260421-0001'
ON CONFLICT DO NOTHING;

INSERT INTO feedback (bill_id, customer_id, rating, comment)
SELECT b.id, b.customer_id, 3, 'Average experience. Checkout was a bit slow today.'
FROM bills b WHERE b.bill_number = 'BILL-20260422-0001'
ON CONFLICT DO NOTHING;
