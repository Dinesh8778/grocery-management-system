// [CONTROLLER] WhatsApp - send bill and feedback messages
const whatsappService = require('../services/whatsappService');
const { Bill, Customer } = require('../models');
const { success, error } = require('../utils/response');
const fs = require('fs');
const path = require('path');

// POST /api/whatsapp/send-bill
const sendBill = async (req, res) => {
  try {
    const { bill_id } = req.body;

    if (!bill_id) return error(res, 'bill_id is required.', 400);

    const bill = await Bill.findByPk(bill_id, {
      include: [{ model: Customer, as: 'customer' }],
    });

    if (!bill) return error(res, 'Bill not found.', 404);
    if (!bill.customer) return error(res, 'No customer associated with this bill.', 400);

    const pdfUrl = `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/bills/${bill.id}/pdf`;

    const result = await whatsappService.sendBillMessage(
      bill.customer.phone,
      bill.bill_number,
      bill.total,
      pdfUrl,
      bill.customer.name
    );

    // Mark bill as WA sent
    await bill.update({ wa_sent: true });

    return success(res, result, 'WhatsApp bill message sent');
  } catch (err) {
    console.error('[WHATSAPP] sendBill error:', err.message);
    return error(res, 'Failed to send WhatsApp message.', 500);
  }
};

// POST /api/whatsapp/send-feedback
const sendFeedbackRequest = async (req, res) => {
  try {
    const { bill_id } = req.body;

    if (!bill_id) return error(res, 'bill_id is required.', 400);

    const bill = await Bill.findByPk(bill_id, {
      include: [{ model: Customer, as: 'customer' }],
    });

    if (!bill) return error(res, 'Bill not found.', 404);
    if (!bill.customer) return error(res, 'No customer associated with this bill.', 400);

    const result = await whatsappService.sendFeedbackRequest(
      bill.customer.phone,
      bill.bill_number,
      bill.id,
      bill.customer.name
    );

    return success(res, result, 'WhatsApp feedback request sent');
  } catch (err) {
    console.error('[WHATSAPP] sendFeedbackRequest error:', err.message);
    return error(res, 'Failed to send feedback request.', 500);
  }
};

// GET /api/whatsapp/logs (admin only)
const getLogs = async (req, res) => {
  try {
    const logPath = path.join(__dirname, '../../mock_wa_log.json');

    if (!fs.existsSync(logPath)) {
      return success(res, [], 'No WhatsApp logs found');
    }

    const raw = fs.readFileSync(logPath, 'utf-8');
    const logs = JSON.parse(raw);

    // Paginate
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const start = (page - 1) * limit;
    const paginated = logs.slice(start, start + limit).reverse();

    return success(res, {
      logs: paginated,
      total: logs.length,
      page,
      limit,
    }, 'WhatsApp logs retrieved');
  } catch (err) {
    console.error('[WHATSAPP] getLogs error:', err.message);
    return error(res, 'Failed to retrieve logs.', 500);
  }
};

module.exports = { sendBill, sendFeedbackRequest, getLogs };
