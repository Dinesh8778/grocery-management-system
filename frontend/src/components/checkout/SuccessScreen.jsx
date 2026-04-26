import React from 'react';

const SuccessScreen = ({ order, onNewSale, onDownloadPdf, onSendWhatsApp }) => {
  return (
    <div className="flex flex-col items-center text-center py-6 px-4">

      {/* Success icon */}
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center
                      justify-center mb-4">
        <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24"
             stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h2 className="text-xl font-bold text-gray-800 mb-1">
        Purchase completed</h2>
      <p className="text-sm text-gray-500 mb-4">
        Transaction processed successfully</p>

      {/* Transaction details card */}
      <div className="w-full bg-gray-50 rounded-xl p-4 text-left
                      space-y-2 mb-4 border border-gray-200">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Transaction ID</span>
          <span className="font-mono font-medium text-indigo-700">
            {order.order_number}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Customer</span>
          <span className="font-medium">
            {order.customer_name || 'Walk-in'}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Payment</span>
          <span className="font-medium uppercase">{order.payment_method}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Total</span>
          <span className="font-bold text-gray-800">
            ₹{parseFloat(order.total).toFixed(2)}</span>
        </div>
        {order.payment_method === 'cash' &&
         parseFloat(order.change_returned) > 0 && (
          <div className="flex justify-between text-sm bg-green-50 px-3 py-2
                          rounded-lg border border-green-200">
            <span className="text-green-700 font-medium">Change returned</span>
            <span className="text-green-700 font-bold">
              ₹{parseFloat(order.change_returned).toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="w-full space-y-2">
        <button onClick={onDownloadPdf}
          className="w-full py-2.5 border-2 border-indigo-200 text-indigo-700
                     rounded-xl text-sm font-medium hover:bg-indigo-50
                     flex items-center justify-center gap-2">
          Download PDF invoice
        </button>

        {order.customer_phone && (
          <button onClick={onSendWhatsApp}
            className="w-full py-2.5 border-2 border-green-200 text-green-700
                       rounded-xl text-sm font-medium hover:bg-green-50
                       flex items-center justify-center gap-2">
            Send WhatsApp receipt
          </button>
        )}

        <button onClick={onNewSale}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700
                     text-white rounded-xl text-sm font-medium">
          New sale
        </button>
      </div>
    </div>
  );
};

export default SuccessScreen;
