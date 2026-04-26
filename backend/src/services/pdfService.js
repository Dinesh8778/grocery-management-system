'use strict';
const PDFDocument = require('pdfkit');
const path        = require('path');
const fse         = require('fs-extra');

const INVOICE_DIR = path.join(__dirname, '../../uploads/invoices');

fse.ensureDirSync(INVOICE_DIR);

function buildDoc(doc, data) {
  const {
    orderNumber, billNumber, createdAt,
    customerName, customerPhone,
    paymentMethod, items,
    subtotal, taxAmount, discount, total,
    storeName, storeAddress, storePhone, storeGST
  } = data;

  const W = 515;

  doc.fontSize(22).font('Helvetica-Bold')
     .fillColor('#3730A3')
     .text(storeName, { align: 'center' });

  doc.fontSize(9).font('Helvetica').fillColor('#555')
     .text(storeAddress || '', { align: 'center' })
     .text(storePhone   || '', { align: 'center' })
     .text('GST: ' + (storeGST || ''), { align: 'center' });

  doc.moveDown(0.3);
  doc.moveTo(50, doc.y).lineTo(50 + W, doc.y)
     .strokeColor('#3730A3').lineWidth(1.5).stroke();
  doc.moveDown(0.5);

  doc.fontSize(10).font('Helvetica-Bold').fillColor('#000');
  const ref = orderNumber || billNumber || 'N/A';
  doc.text('Invoice no : ' + ref);
  doc.font('Helvetica').fontSize(9).fillColor('#444');
  doc.text('Date       : ' + new Date(createdAt)
    .toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }));
  doc.text('Customer   : ' + (customerName  || 'Walk-in customer'));
  doc.text('Phone      : ' + (customerPhone || '-'));
  doc.text('Payment    : ' + (paymentMethod || 'Cash').toUpperCase());

  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(50 + W, doc.y)
     .strokeColor('#ddd').lineWidth(1).stroke();
  doc.moveDown(0.4);

  const col = { name: 50, qty: 280, rate: 330, tax: 400, total: 455 };
  const rowH = 18;
  const headerY = doc.y;

  doc.fontSize(9).font('Helvetica-Bold').fillColor('#3730A3');
  doc.text('Product',    col.name,  headerY, { width: 220 });
  doc.text('Qty',        col.qty,   headerY, { width: 45,  align: 'center' });
  doc.text('Rate',       col.rate,  headerY, { width: 65,  align: 'right'  });
  doc.text('Tax%',       col.tax,   headerY, { width: 50,  align: 'right'  });
  doc.text('Amount',     col.total, headerY, { width: 70,  align: 'right'  });

  doc.moveTo(50, doc.y + 3).lineTo(50 + W, doc.y + 3)
     .strokeColor('#3730A3').lineWidth(0.8).stroke();
  doc.moveDown(0.4);

  doc.font('Helvetica').fontSize(9).fillColor('#000');
  const safeItems = Array.isArray(items) ? items : [];
  safeItems.forEach((item, i) => {
    const ry = doc.y;
    if (i % 2 === 0) {
      doc.rect(48, ry - 2, W + 4, rowH)
         .fillColor('#F5F5FF').fill();
      doc.fillColor('#000');
    }
    const name  = String(item.product_name || item.name || 'Item');
    const qty   = String(item.qty || 0);
    const price = parseFloat(item.unit_price  || item.price || 0).toFixed(2);
    const taxP  = parseFloat(item.tax_percent || 0).toFixed(0);
    const total = parseFloat(item.line_total  || item.total || 0).toFixed(2);

    doc.text(name,         col.name,  ry, { width: 220                  });
    doc.text(qty,          col.qty,   ry, { width: 45,  align: 'center' });
    doc.text('Rs.' + price,col.rate,  ry, { width: 65,  align: 'right'  });
    doc.text(taxP + '%',   col.tax,   ry, { width: 50,  align: 'right'  });
    doc.text('Rs.' + total,col.total, ry, { width: 70,  align: 'right'  });
    doc.moveDown(0.25);
  });

  doc.moveDown(0.2);
  doc.moveTo(50, doc.y).lineTo(50 + W, doc.y)
     .strokeColor('#ddd').lineWidth(1).stroke();
  doc.moveDown(0.4);

  const tx = 350;
  const tw = 215;
  doc.font('Helvetica').fontSize(10).fillColor('#000');

  doc.text('Subtotal:',
    tx, doc.y, { width: tw, continued: true });
  doc.text('Rs.' + parseFloat(subtotal  || 0).toFixed(2),
    { align: 'right' });

  doc.text('Tax:',
    tx, doc.y, { width: tw, continued: true });
  doc.text('Rs.' + parseFloat(taxAmount || 0).toFixed(2),
    { align: 'right' });

  if (parseFloat(discount || 0) > 0) {
    doc.fillColor('#16a34a');
    doc.text('Discount:',
      tx, doc.y, { width: tw, continued: true });
    doc.text('-Rs.' + parseFloat(discount).toFixed(2),
      { align: 'right' });
    doc.fillColor('#000');
  }

  doc.moveDown(0.2);
  doc.moveTo(tx, doc.y).lineTo(50 + W, doc.y)
     .strokeColor('#3730A3').lineWidth(1.2).stroke();
  doc.moveDown(0.2);

  doc.font('Helvetica-Bold').fontSize(13).fillColor('#3730A3');
  doc.text('TOTAL:',
    tx, doc.y, { width: tw, continued: true });
  doc.text('Rs.' + parseFloat(total || 0).toFixed(2),
    { align: 'right' });

  doc.moveDown(2);
  doc.moveTo(50, doc.y).lineTo(50 + W, doc.y)
     .strokeColor('#eee').lineWidth(1).stroke();
  doc.moveDown(0.5);
  doc.font('Helvetica').fontSize(8).fillColor('#aaa')
     .text('Thank you for shopping with us!', { align: 'center' })
     .text('This is a computer-generated invoice.', { align: 'center' });
}

function getStoreInfo() {
  return {
    storeName:    process.env.STORE_NAME    || 'Fresh Mart',
    storeAddress: process.env.STORE_ADDRESS || '',
    storePhone:   process.env.STORE_PHONE   || '',
    storeGST:     process.env.STORE_GST     || '',
  };
}

function normaliseOrderData(source) {
  const items =
    source.OrderItems  ||
    source.order_items ||
    source.BillItems   ||
    source.bill_items  ||
    source.items       || [];

  const customer = source.Customer || {};

  return {
    orderNumber:   source.order_number || source.bill_number || null,
    billNumber:    source.bill_number  || source.order_number || null,
    createdAt:     source.created_at   || source.createdAt   || new Date(),
    customerName:  source.customer_name  || customer.name  || 'Walk-in',
    customerPhone: source.customer_phone || customer.phone || '-',
    paymentMethod: source.payment_method || 'cash',
    items,
    subtotal:      source.subtotal   || 0,
    taxAmount:     source.tax_amount || 0,
    discount:      source.discount   || 0,
    total:         source.total      || 0,
    ...getStoreInfo(),
  };
}

exports.generateInvoiceBuffer = (source) => {
  return new Promise((resolve, reject) => {
    try {
      const doc    = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];
      doc.on('data',  c  => chunks.push(c));
      doc.on('end',   () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      buildDoc(doc, normaliseOrderData(source));
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

exports.generateInvoice = async (source) => {
  const buffer   = await exports.generateInvoiceBuffer(source);
  const ref      = source.order_number
                || source.bill_number
                || ('INV-' + source.id);
  const filename = ref.replace(/[^a-zA-Z0-9-_]/g, '_') + '.pdf';
  const filepath = path.join(INVOICE_DIR, filename);
  await fse.writeFile(filepath, buffer);
  console.log('[PDF] Saved:', filepath);
  return filepath;
};
