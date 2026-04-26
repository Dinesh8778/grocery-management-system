-- checkout_schema_patch.sql
-- Adds WhatsApp integration tracking fields to the existing orders table

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS whatsapp_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS message_sent_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_orders_whatsapp_status ON orders(whatsapp_status);
