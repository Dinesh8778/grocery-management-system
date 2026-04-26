// [PAGE] Billing - POS screen with product search, cart, and bill generation
import React, { useState, useEffect, useCallback } from 'react';
import api, { ordersAPI } from '../api/axios';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import Badge from '../components/UI/Badge';
import { QRCodeSVG } from 'qrcode.react';
import ReviewOrderModal from '../components/checkout/ReviewOrderModal';
import SuccessScreen from '../components/checkout/SuccessScreen';

const STORE_UPI_ID = import.meta.env.VITE_STORE_UPI_ID || 'storename@upi';

const Billing = () => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [discount, setDiscount] = useState(0);
  const [cardDetails, setCardDetails] = useState({
    cardHolder: '',
    cardNumber: '',
    expiry: '',
    cardType: 'credit'
  });

  const formatCardNumber = (val) =>
    val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExpiry = (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 4);
    return clean.length >= 3
      ? clean.slice(0,2) + '/' + clean.slice(2)
      : clean;
  };

  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState('');

  // NEW CHECKOUT STATE
  const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart' | 'review' | 'success'
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [amountPaid, setAmountPaid] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');

  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const res = await api.get(`/api/products${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setProducts(res.data.data);
    } catch {
      setError('Failed to load products');
    } finally {
      setProductsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock_qty) return prev;
        return prev.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      if (product.stock_qty === 0) return prev;
      return [...prev, { id: product.id, name: product.name, price: parseFloat(product.price), tax_percent: parseFloat(product.tax_percent), qty: 1, stock_qty: product.stock_qty }];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev.map((i) => i.id === productId ? { ...i, qty: Math.max(1, Math.min(i.qty + delta, i.stock_qty)) } : i)
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i.id !== productId));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const taxAmount = cart.reduce((sum, i) => sum + (i.price * i.qty * i.tax_percent) / 100, 0);
  const safeDiscount = Math.min(parseFloat(discount) || 0, subtotal + taxAmount);
  const cartTotal = subtotal + taxAmount - safeDiscount;

  const handleReviewOrder = () => {
    setCheckoutError('');
    if (cart.length === 0) {
      setCheckoutError('Add items to cart first.');
      return;
    }
    if (!paymentMethod) {
      setCheckoutError('Select a payment method.');
      return;
    }
    if (customerPhone && !/^[6-9]\d{9}$/.test(customerPhone.replace(/\D/g, ''))) {
      setCheckoutError('A valid 10-digit customer phone number is required if you want a WhatsApp invoice.');
      return;
    }
    setAmountPaid(String(cartTotal));
    setShowReviewModal(true);
  };

  const handleConfirmPurchase = async (previewData) => {
    const response = await ordersAPI.confirm({
      items:          cart.map(i => ({ product_id: i.id, qty: i.qty })),
      customer_phone: customerPhone || undefined,
      customer_name:  customerName  || undefined,
      payment_method: paymentMethod,
      amount_paid:    parseFloat(amountPaid) || previewData.total,
      discount:       parseFloat(discount)   || 0,
      notes: paymentMethod === 'card' ? `Card ending in ${cardDetails.cardNumber.replace(/\s/g,'').slice(-4)}` : undefined
    });
    const order = response.data.data;
    setCompletedOrder(order);
    setShowReviewModal(false);
    setCheckoutStep('success');
    setCart([]);
    setDiscount(0);
    setCustomerPhone('');
    setCustomerName('');
    setAmountPaid('');
    fetchProducts();
  };

  const handleNewSale = () => {
    setCompletedOrder(null);
    setCheckoutStep('cart');
    setCheckoutError('');
  };

  const handleDownloadPdf = () => {
    const orderId = completedOrder?.order_id || completedOrder?.id;
    const billId  = completedOrder?.bill_id;
    const token   = localStorage.getItem('token') || localStorage.getItem('authToken');
    const base    = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
                      .replace(/\/$/, '');

    const url = orderId
      ? `${base}/api/orders/${orderId}/pdf?token=${token}`
      : `${base}/api/bills/${billId}/pdf?token=${token}`;

    console.log('[PDF] Opening:', url);
    window.open(url, '_blank');
  };

  const handleSendWhatsApp = async () => {
    alert('WhatsApp receipt is queued by the server.');
  };

  return (
    <div className="flex h-[calc(100vh-65px)] overflow-hidden">
      {/* Left: Product Grid */}
      <div className="flex-1 flex flex-col overflow-hidden border-r border-gray-200">
        <div className="p-4 bg-white border-b border-gray-200">
          <input
            type="text"
            placeholder="🔍 Search products by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {productsLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {products.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={product.stock_qty === 0}
                  className={`text-left p-3 rounded-xl border-2 transition-all ${
                    product.stock_qty === 0
                      ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                      : 'border-gray-200 bg-white hover:border-primary-400 hover:shadow-md cursor-pointer'
                  }`}
                >
                  <div className="text-2xl mb-1">
                    {product.category === 'Dairy' ? '🥛' : product.category === 'Beverages' ? '🥤' : product.category === 'Grains' ? '🌾' : product.category === 'Snacks' ? '🍿' : product.category === 'Cleaning' ? '🧹' : '📦'}
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{product.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{product.category}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-primary-600 font-bold text-sm">₹{parseFloat(product.price).toFixed(2)}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${product.stock_qty <= product.low_stock_threshold ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                      {product.stock_qty} left
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-80 flex flex-col bg-white">
        <div className="p-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">🛒 Cart ({cart.length} items)</h3>
        </div>

        {checkoutStep === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p className="text-4xl mb-2">🛒</p>
                  <p className="text-sm">Cart is empty</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{item.name}</p>
                      <p className="text-xs text-gray-500">₹{item.price.toFixed(2)} × {item.qty}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 text-xs font-bold flex items-center justify-center">−</button>
                      <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 text-xs font-bold flex items-center justify-center">+</button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-600 text-xs ml-1">✕</button>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-gray-200 space-y-2">
              <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Customer Details <span className="text-gray-400 font-normal">(Optional)</span></label>
              <input
                type="tel"
                placeholder="WhatsApp Number (10 digits)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="input-field text-xs border-indigo-200 focus:border-indigo-500"
              />
              <input
                  type="text"
                  placeholder="Customer name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="input-field text-xs"
                />
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-field text-xs mt-2">
                <option value="cash">💵 Cash</option>
                <option value="card">💳 Card</option>
                <option value="upi">📱 UPI</option>
              </select>
              {paymentMethod === 'upi' && cartTotal > 0 && (
                <div className="mt-4 flex flex-col items-center gap-2 p-4 border border-indigo-200 rounded-xl bg-indigo-50">
                  <p className="text-sm font-medium text-indigo-700">
                    Scan to pay ₹{cartTotal.toFixed(2)}
                  </p>
                  <QRCodeSVG
                    value={`upi://pay?pa=${STORE_UPI_ID}&pn=FreshMart&am=${cartTotal.toFixed(2)}&cu=INR`}
                    size={180}
                    bgColor="#EEF2FF"
                    fgColor="#3730A3"
                    level="H"
                    includeMargin={true}
                  />
                  <p className="text-xs text-indigo-500">UPI ID: {STORE_UPI_ID}</p>
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="mt-4 p-4 border border-gray-200 rounded-xl bg-gray-50 flex flex-col gap-3">
                  <p className="text-xs text-gray-500 bg-amber-100 text-amber-700 px-3 py-1 rounded-lg text-center">
                    Swipe / Insert card at terminal — enter details for record
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCardDetails(p => ({...p, cardType:'credit'}))}
                      className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${cardDetails.cardType === 'credit' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300'}`}
                    >Credit</button>
                    <button
                      type="button"
                      onClick={() => setCardDetails(p => ({...p, cardType:'debit'}))}
                      className={`flex-1 py-1.5 rounded-lg text-sm font-medium border ${cardDetails.cardType === 'debit' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300'}`}
                    >Debit</button>
                  </div>
                  <input
                    type="text"
                    placeholder="Cardholder name"
                    value={cardDetails.cardHolder}
                    onChange={e => setCardDetails(p => ({...p, cardHolder: e.target.value}))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <input
                    type="text"
                    placeholder="Card number (1234 5678 9012 3456)"
                    value={cardDetails.cardNumber}
                    onChange={e => setCardDetails(p => ({
                      ...p, cardNumber: formatCardNumber(e.target.value)
                    }))}
                    maxLength={19}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400 tracking-widest"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="MM/YY"
                      value={cardDetails.expiry}
                      onChange={e => setCardDetails(p => ({
                        ...p, expiry: formatExpiry(e.target.value)
                      }))}
                      maxLength={5}
                      className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <div className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-400 bg-white flex items-center">
                      CVV on terminal
                    </div>
                  </div>
                </div>
              )}
              <input
                type="number"
                placeholder="Discount (₹)"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                min="0"
                className="input-field text-xs"
              />
            </div>

            {checkoutError && (
              <p className="px-3 py-2 text-xs text-red-600 bg-red-50">{checkoutError}</p>
            )}

            <div className="p-3 bg-gray-50 mt-auto shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
               <div className="border-t pt-3 space-y-1 text-sm">
                 <div className="flex justify-between text-gray-600">
                   <span>Subtotal</span>
                   <span>₹{subtotal.toFixed(2)}</span>
                 </div>
                 <div className="flex justify-between text-gray-600">
                   <span>Tax</span>
                   <span>₹{taxAmount.toFixed(2)}</span>
                 </div>
                 {safeDiscount > 0 && (
                   <div className="flex justify-between text-green-600">
                     <span>Discount</span>
                     <span>-₹{safeDiscount.toFixed(2)}</span>
                   </div>
                 )}
                 <div className="flex justify-between text-lg font-bold text-indigo-700 pt-2 border-t border-indigo-200">
                   <span>Total</span>
                   <span>₹{cartTotal.toFixed(2)}</span>
                 </div>
               </div>

               <button
                 onClick={handleReviewOrder}
                 disabled={cart.length === 0}
                 className="w-full mt-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2">
                 Review order
               </button>
            </div>
          </>
        )}

        {checkoutStep === 'success' && completedOrder && (
          <SuccessScreen
            order={completedOrder}
            onNewSale={handleNewSale}
            onDownloadPdf={handleDownloadPdf}
            onSendWhatsApp={handleSendWhatsApp}
          />
        )}
      </div>

      <ReviewOrderModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        cart={cart}
        discount={discount}
        paymentMethod={paymentMethod}
        customerPhone={customerPhone}
        customerName={customerName}
        amountPaid={amountPaid}
        setAmountPaid={setAmountPaid}
        onConfirm={handleConfirmPurchase}
      />
    </div>
  );
};

export default Billing;
