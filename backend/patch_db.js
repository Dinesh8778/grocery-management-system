const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('./database.sqlite');

db.serialize(() => {
  db.run("ALTER TABLE orders ADD COLUMN whatsapp_status VARCHAR(20) DEFAULT 'pending'", (e) => {
    if (e && !e.message.includes('duplicate column')) console.error('T1 Error:', e);
    else console.log('col whatsapp_status ok');
  });
  
  db.run("ALTER TABLE orders ADD COLUMN message_sent_at TIMESTAMP", (e) => {
    if (e && !e.message.includes('duplicate column')) console.error('T2 Error:', e);
    else console.log('col message_sent_at ok');
  });

  db.run("CREATE INDEX idx_orders_whatsapp_status ON orders(whatsapp_status)", (e) => {
    if (e && !e.message.includes('already exists')) console.error('T3 Error:', e);
    else console.log('index idx_orders_whatsapp_status ok');
  });
});
