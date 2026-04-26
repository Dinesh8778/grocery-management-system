INSERT INTO wholesalers (name, contact_name, phone, whatsapp, email, address) VALUES
('Agro Suppliers Pvt Ltd', 'Ramesh Kumar',  '+919876540001', '+919876540001', 'agro@suppliers.in',     '14 Industrial Area, Chennai'),
('Metro Wholesale Co',     'Priya Nair',    '+919876540002', '+919876540002', 'metro@wholesale.in',    '88 Market Road, Coimbatore'),
('FoodBridge Distributors','Suresh Menon',  '+919876540003', '+919876540003', 'info@foodbridge.in',    '23 Supply Zone, Madurai')
ON CONFLICT DO NOTHING;

-- Link products to wholesalers
INSERT INTO wholesaler_products (wholesaler_id, product_id, unit_cost, min_order_qty, lead_days)
SELECT w.id, p.id, p.cost_price, 20, 2
FROM wholesalers w, products p
WHERE w.name = 'Agro Suppliers Pvt Ltd' AND p.sku IN ('GRAIN-001', 'GRAIN-002', 'GRAIN-003')
ON CONFLICT DO NOTHING;

INSERT INTO wholesaler_products (wholesaler_id, product_id, unit_cost, min_order_qty, lead_days)
SELECT w.id, p.id, p.cost_price, 30, 1
FROM wholesalers w, products p
WHERE w.name = 'Metro Wholesale Co' AND p.sku IN ('DAIRY-001', 'DAIRY-002', 'DAIRY-003', 'DAIRY-004')
ON CONFLICT DO NOTHING;

INSERT INTO wholesaler_products (wholesaler_id, product_id, unit_cost, min_order_qty, lead_days)
SELECT w.id, p.id, p.cost_price, 50, 3
FROM wholesalers w, products p
WHERE w.name = 'FoodBridge Distributors' AND p.sku IN ('BEV-001', 'BEV-002', 'BEV-003')
ON CONFLICT DO NOTHING;

-- PO-20240501-0001: Rice 50 units, Agro Suppliers, status=delivered
INSERT INTO purchase_orders (po_number, wholesaler_id, product_id, product_name, ordered_qty, unit_cost, total_cost, status, wa_sent, wa_sent_at, delivered_at)
SELECT 'PO-20240501-0001', w.id, p.id, p.name, 50, p.cost_price, 50 * p.cost_price, 'delivered', true, NOW() - INTERVAL '5 days', NOW() - INTERVAL '2 days'
FROM wholesalers w, products p
WHERE w.name = 'Agro Suppliers Pvt Ltd' AND p.sku = 'GRAIN-001'
ON CONFLICT (po_number) DO NOTHING;

-- PO-20240502-0002: Milk 30 units, Metro Wholesale, status=pending, wa_sent=true
INSERT INTO purchase_orders (po_number, wholesaler_id, product_id, product_name, ordered_qty, unit_cost, total_cost, status, wa_sent, wa_sent_at)
SELECT 'PO-20240502-0002', w.id, p.id, p.name, 30, p.cost_price, 30 * p.cost_price, 'pending', true, NOW()
FROM wholesalers w, products p
WHERE w.name = 'Metro Wholesale Co' AND p.sku = 'DAIRY-001'
ON CONFLICT (po_number) DO NOTHING;

-- Low stock alerts
-- 3 alerts (Paneer, Tea, Chips from seed.sql LOW STOCK comments)
INSERT INTO low_stock_alerts (product_id, product_name, current_qty, threshold, is_resolved)
SELECT id, name, stock_qty, low_stock_threshold, false
FROM products
WHERE sku IN ('DAIRY-003', 'BEV-003')
ON CONFLICT DO NOTHING;

-- Resolve one alert
INSERT INTO low_stock_alerts (product_id, product_name, current_qty, threshold, is_resolved, resolved_at)
SELECT id, name, stock_qty, low_stock_threshold, true, NOW()
FROM products
WHERE sku = 'SNACK-002'
ON CONFLICT DO NOTHING;
