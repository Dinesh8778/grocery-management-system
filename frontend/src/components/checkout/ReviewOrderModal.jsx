import { useState, useEffect } from 'react';
import { ordersAPI } from '../../api/axios';
import Modal from '../UI/Modal';
import { QRCodeSVG } from 'qrcode.react';

const ReviewOrderModal = ({
  isOpen, onClose, cart, discount, paymentMethod,
  customerPhone, customerName, amountPaid, setAmountPaid,
  onConfirm
}) => {
  const [preview,    setPreview]    = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error,      setError]      = useState('');

  useEffect(() => {
    if (!isOpen || cart.length === 0) return;
    setLoading(true);
    setError('');
    ordersAPI.preview({
      items:          cart.map(i => ({ product_id: i.id, qty: i.qty })),
      discount:       parseFloat(discount) || 0,
      payment_method: paymentMethod
    })
    .then(r => setPreview(r.data.data))
    .catch(e => setError(e.response?.data?.message || 'Preview failed'))
    .finally(() => setLoading(false));
  }, [isOpen, cart, discount, paymentMethod]);

  const changeReturned = paymentMethod === 'cash'
    ? Math.max(0, (parseFloat(amountPaid) || 0) - (preview?.total || 0))
    : 0;
  const insufficientCash = paymentMethod === 'cash'
    && (parseFloat(amountPaid) || 0) < (preview?.total || 0);

  const handleConfirm = async () => {
    setConfirming(true);
    setError('');
    try {
      await onConfirm({
        ...preview,
        amount_paid: parseFloat(amountPaid) || preview?.total
      });
    } catch (e) {
      setError(e.message);
      setConfirming(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Order review"
           size="lg">
      {loading && (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-indigo-200
                          border-t-indigo-600 rounded-full animate-spin"/>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700
                        rounded-xl px-4 py-3 text-sm mb-4">{error}</div>
      )}

      {preview && !loading && (
        <>
          {/* Items table */}
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 text-gray-500 font-medium">
                    Product</th>
                  <th className="text-center py-2 text-gray-500 font-medium">
                    Qty</th>
                  <th className="text-right py-2 text-gray-500 font-medium">
                    Price</th>
                  <th className="text-right py-2 text-gray-500 font-medium">
                    Total</th>
                </tr>
              </thead>
              <tbody>
                {preview.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="py-2">
                      <p className="font-medium text-gray-800">
                        {item.product_name}</p>
                      <p className="text-xs text-gray-400">{item.category}</p>
                    </td>
                    <td className="text-center py-2 text-gray-700">
                      {item.qty}</td>
                    <td className="text-right py-2 text-gray-700">
                      ₹{item.unit_price.toFixed(2)}</td>
                    <td className="text-right py-2 font-medium text-gray-800">
                      ₹{item.line_total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t border-gray-200 pt-3 space-y-1">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>₹{preview.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Tax</span>
              <span>₹{preview.tax_amount.toFixed(2)}</span>
            </div>
            {preview.discount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount</span>
                <span>-₹{preview.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold
                            text-indigo-700 pt-2 border-t border-indigo-200">
              <span>Total</span>
              <span>₹{preview.total.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment section */}
          <div className="mt-4 p-3 bg-gray-50 rounded-xl">
            <p className="text-xs font-medium text-gray-500 mb-2">
              PAYMENT</p>
            <span className="inline-block bg-indigo-100 text-indigo-700
                             text-xs font-medium px-3 py-1 rounded-full mb-3">
              {paymentMethod.toUpperCase()}
            </span>

            {paymentMethod === 'cash' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Amount received (₹)</label>
                  <input
                    type="number"
                    min={preview.total}
                    step="0.01"
                    value={amountPaid}
                    onChange={e => setAmountPaid(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg
                               px-3 py-2 text-sm focus:outline-none
                               focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
                {insufficientCash ? (
                  <p className="text-xs text-red-600 font-medium">
                    Insufficient amount — short by
                    ₹{(preview.total - parseFloat(amountPaid||0)).toFixed(2)}
                  </p>
                ) : (
                  <div className="flex justify-between text-sm font-medium
                                  text-green-700 bg-green-50 px-3 py-2
                                  rounded-lg">
                    <span>Change to return</span>
                    <span>₹{changeReturned.toFixed(2)}</span>
                  </div>
                )}
              </div>
            )}

            {paymentMethod === 'upi' && (
              <div className="flex flex-col items-center gap-1 py-2">
                <QRCodeSVG
                  value={`upi://pay?pa=${
                    import.meta.env.VITE_STORE_UPI_ID||'store@upi'
                  }&pn=FreshMart&am=${preview.total}&cu=INR`}
                  size={140} level="H"
                  bgColor="transparent" fgColor="#3730A3"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Scan to pay ₹{preview.total.toFixed(2)}</p>
              </div>
            )}
          </div>

          {customerPhone && (
            <p className="text-xs text-gray-500 mt-2">
              Customer: {customerName || 'Walk-in'} | {customerPhone}
            </p>
          )}
        </>
      )}

      {/* Footer */}
      <div className="flex gap-3 mt-6">
        <button onClick={onClose}
          className="flex-1 py-2.5 border border-gray-300 rounded-xl
                     text-sm font-medium text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={confirming || insufficientCash || loading || !preview}
          className="flex-2 flex-grow py-2.5 bg-indigo-600 hover:bg-indigo-700
                     disabled:opacity-50 disabled:cursor-not-allowed
                     text-white rounded-xl text-sm font-medium
                     flex items-center justify-center gap-2">
          {confirming
            ? <><div className="w-4 h-4 border-2 border-white/30
                                border-t-white rounded-full animate-spin"/>
                Processing...</>
            : 'Confirm purchase'}
        </button>
      </div>
    </Modal>
  );
};

export default ReviewOrderModal;
