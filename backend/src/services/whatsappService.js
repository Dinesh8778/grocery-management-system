// [SERVICE] WhatsApp Cloud API - mock and live modes
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const LOG_FILE = path.join(__dirname, '../../mock_wa_log.json');

/**
 * Append a log entry to mock_wa_log.json
 */
const appendLog = (entry) => {
  let logs = [];
  if (fs.existsSync(LOG_FILE)) {
    try {
      logs = JSON.parse(fs.readFileSync(LOG_FILE, 'utf-8'));
    } catch {
      logs = [];
    }
  }
  logs.push({ ...entry, timestamp: new Date().toISOString() });
  fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
};

/**
 * Build WhatsApp Cloud API payload (template message format)
 */
const buildBillPayload = (phone, billNumber, total, pdfUrl, customerName) => ({
  messaging_product: 'whatsapp',
  recipient_type: 'individual',
  to: phone,
  type: 'template',
  template: {
    name: 'bill_notification',
    language: { code: 'en' },
    components: [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: customerName || 'Customer' },
          { type: 'text', text: billNumber },
          { type: 'text', text: `₹${parseFloat(total).toFixed(2)}` },
          { type: 'text', text: pdfUrl },
        ],
      },
    ],
  },
});

const buildFeedbackPayload = (phone, billNumber, billId, customerName) => ({
  messaging_product: 'whatsapp',
  recipient_type: 'individual',
  to: phone,
  type: 'template',
  template: {
    name: 'feedback_request',
    language: { code: 'en' },
    components: [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: customerName || 'Customer' },
          { type: 'text', text: `${env.whatsapp.feedbackBaseUrl}?bill=${billId}` },
        ],
      },
    ],
  },
});

/**
 * Send bill notification via WhatsApp
 * Template: "Hello {name}, your bill #{bill_number} for ₹{total} is ready. Download: {pdf_url}"
 */
const sendBillMessage = async (phone, billNumber, total, pdfUrl, customerName) => {
  const payload = buildBillPayload(phone, billNumber, total, pdfUrl, customerName);

  if (env.whatsapp.mode === 'live') {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${env.whatsapp.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`[WA-LIVE] Bill message sent to ${phone}:`, response.data);
      return { success: true, mock: false, message_id: response.data?.messages?.[0]?.id };
    } catch (err) {
      console.error(`[WA-LIVE] Failed to send bill message to ${phone}:`, err.response?.data || err.message);
      // Do NOT crash — log and return failure gracefully
      return { success: false, mock: false, error: err.message };
    }
  }

  // WA_MODE=mock (default)
  const mockId = `mock_${Date.now()}`;
  console.log(`[WA-MOCK] Bill message payload for ${phone}:`, JSON.stringify(payload, null, 2));
  appendLog({ type: 'bill_notification', phone, billNumber, payload, mock_id: mockId });

  return { success: true, mock: true, message_id: mockId };
};

/**
 * Send feedback request via WhatsApp
 * Template: "Hi {name}, how was your experience? Rate us: {feedback_url}?bill={bill_id}"
 */
const sendFeedbackRequest = async (phone, billNumber, billId, customerName) => {
  const payload = buildFeedbackPayload(phone, billNumber, billId, customerName);

  if (env.whatsapp.mode === 'live') {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${env.whatsapp.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`[WA-LIVE] Feedback request sent to ${phone}:`, response.data);
      return { success: true, mock: false, message_id: response.data?.messages?.[0]?.id };
    } catch (err) {
      console.error(`[WA-LIVE] Failed to send feedback request to ${phone}:`, err.response?.data || err.message);
      return { success: false, mock: false, error: err.message };
    }
  }

  // WA_MODE=mock
  const mockId = `mock_${Date.now()}`;
  console.log(`[WA-MOCK] Feedback request payload for ${phone}:`, JSON.stringify(payload, null, 2));
  appendLog({ type: 'feedback_request', phone, billNumber, billId, payload, mock_id: mockId });

  return { success: true, mock: true, message_id: mockId };
};

const sendReorderRequest = async (wholesaler, product, purchaseOrder) => {
  const message = [
    `*Low Stock Alert - Reorder Request*`,
    `Store: ${process.env.STORE_NAME || 'Fresh Mart'}`,
    `Product: ${product.name}`,
    `Current Stock: ${product.stock_qty} units`,
    `Reorder Qty: ${purchaseOrder.ordered_qty} units`,
    `PO Number: ${purchaseOrder.po_number}`,
    `Unit Cost: Rs.${purchaseOrder.unit_cost || 'TBD'}`,
    `Please confirm this order by replying with the PO number.`
  ].join('\n');

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: wholesaler.whatsapp,
    type: 'text',
    text: { body: message }
  };

  if (env.whatsapp.mode === 'live') {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${env.whatsapp.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`[WA-LIVE] Reorder request sent to ${wholesaler.whatsapp}:`, response.data);
    } catch (err) {
      console.error(`[WA-LIVE] Failed to send reorder request to ${wholesaler.whatsapp}:`, err.response?.data || err.message);
      return { success: false, mock: false, error: err.message };
    }
  } else {
    // MOCK: log to console and append to mock_wa_log.json
    console.log('[WA-MOCK REORDER]', JSON.stringify(payload, null, 2));
    appendLog({ type: 'reorder', timestamp: new Date().toISOString(), to: wholesaler.whatsapp, payload });
  }

  // Update purchase_orders SET wa_sent = true, wa_sent_at = NOW()
  const { PurchaseOrder } = require('../models');
  await PurchaseOrder.update(
    { wa_sent: true, wa_sent_at: new Date() },
    { where: { id: purchaseOrder.id } }
  );

  return { success: true, mock: env.whatsapp.mode !== 'live' };
};

/**
 * Send Invoice Attachment (Option A) or Fallback Text (Option B)
 */
const sendInvoiceAttachment = async (phone, orderData, pdfPath) => {
  const isLive = env.whatsapp.mode === 'live';

  if (!isLive) {
    // WA_MODE=mock
    const mockId = `mock_doc_${Date.now()}`;
    const payload = {
      type: 'document_mock',
      phone,
      orderNumber: orderData.order_number,
      pdfPath
    };
    console.log(`[WA-MOCK] Invoice attachment payload for ${phone}:`, payload);
    appendLog(payload);
    return { success: true, mock: true, message_id: mockId };
  }

  // Live Mode:
  const orderNumber = orderData.order_number || 'N/A';
  const total = parseFloat(orderData.total || 0).toFixed(2);
  const items = Array.isArray(orderData.OrderItems) ? orderData.OrderItems : (Array.isArray(orderData.items) ? orderData.items : []);
  const paymentMethod = orderData.payment_method || 'CASH';

  let sendResponse = null;

  try {
    if (pdfPath && fs.existsSync(pdfPath)) {
      // Option A: PDF Attachment
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', fs.createReadStream(pdfPath));
      form.append('type', 'document');
      form.append('messaging_product', 'whatsapp');

      // 1. Upload Media
      const uploadUrl = `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/media`;
      const uploadRes = await axios.post(uploadUrl, form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${env.whatsapp.accessToken}`
        }
      });
      
      const mediaId = uploadRes.data.id;

      // 2. Send Document Template
      const docPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone,
        type: 'document',
        document: {
          id: mediaId,
          caption: "Thank you for shopping with Fresh Mart. Your invoice is attached.",
          filename: `Invoice_${orderNumber}.pdf`
        }
      };

      const msgUrl = `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/messages`;
      sendResponse = await axios.post(msgUrl, docPayload, {
        headers: {
          Authorization: `Bearer ${env.whatsapp.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

    } else {
      throw new Error("PDF not found, triggering fallback");
    }
  } catch (err) {
    console.warn(`[WA-LIVE] PDF Attachment failed for ${phone}. Falling back to formatted text. Error:`, err.response?.data || err.message);
    
    // Option B: Format Text Bill Message
    let textBill = `*Invoice ID:* ${orderNumber}\n*Date:* ${new Date().toLocaleDateString('en-IN')}\n\n*Items:*\n`;
    items.forEach(i => {
      textBill += `- ${i.product_name || i.name} (x${i.qty}): ₹${i.line_total || i.total}\n`;
    });
    textBill += `\n*Total:* ₹${total}\n*Payment Mode:* ${paymentMethod.toUpperCase()}\n\nThank you for shopping with Fresh Mart!`;

    const textPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phone,
      type: 'text',
      text: { body: textBill }
    };

    try {
      const msgUrl = `https://graph.facebook.com/v18.0/${env.whatsapp.phoneNumberId}/messages`;
      sendResponse = await axios.post(msgUrl, textPayload, {
        headers: {
          Authorization: `Bearer ${env.whatsapp.accessToken}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (fallbackErr) {
      console.error(`[WA-LIVE] Text fallback failed for ${phone}:`, fallbackErr.response?.data || fallbackErr.message);
      return { success: false, mock: false, error: fallbackErr.message };
    }
  }

  return { 
    success: true, 
    mock: false, 
    message_id: sendResponse?.data?.messages?.[0]?.id 
  };
};

module.exports = { sendBillMessage, sendFeedbackRequest, sendReorderRequest, sendInvoiceAttachment };
