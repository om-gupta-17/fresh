import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, CreditCard, Truck, MapPin, Loader2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ordersApi } from '../services/api';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

interface CartSidebarProps {
  onShowLogin: () => void;
  onNavigate: (page: string) => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({ onShowLogin, onNavigate }) => {
  const { cart, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const { user } = useAuth();
  const [isCheckout, setIsCheckout] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'paypal'>('cod');
  const [deliveryInfo, setDeliveryInfo] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    zip: '',
    notes: '',
    lat: null as number | null,
    lng: null as number | null,
  });

  const handleCheckout = () => {
    if (!user) {
      onShowLogin();
      return;
    }
    setIsCheckout(true);
    setDeliveryInfo(prev => ({ ...prev, name: user.name }));
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation not supported by your browser');
      return;
    }

    setIsGettingLocation(true);
    setLocationStatus('Getting your location...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setDeliveryInfo(prev => ({ ...prev, lat: latitude, lng: longitude }));
        
        // Try to get address from coordinates using reverse geocoding
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          if (data.address) {
            const addr = data.address;
            setDeliveryInfo(prev => ({
              ...prev,
              address: `${addr.road || ''} ${addr.house_number || ''}`.trim() || data.display_name?.split(',')[0] || '',
              city: addr.city || addr.town || addr.village || addr.county || '',
              zip: addr.postcode || '',
            }));
          }
          setLocationStatus('Location found!');
        } catch {
          setLocationStatus('Location coordinates saved');
        }
        setIsGettingLocation(false);
      },
      (error) => {
        setLocationStatus(`Error: ${error.message}`);
        setIsGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handlePlaceOrder = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const orderData = {
        items: cart.map(item => ({
          product: item.product._id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        total: cartTotal,
        deliveryName: deliveryInfo.name,
        deliveryPhone: deliveryInfo.phone,
        deliveryAddress: deliveryInfo.address,
        deliveryCity: deliveryInfo.city,
        deliveryZip: deliveryInfo.zip,
        deliveryNotes: deliveryInfo.notes,
        deliveryLat: deliveryInfo.lat,
        deliveryLng: deliveryInfo.lng,
        paymentMethod: paymentMethod,
      };

      const result = await ordersApi.create(orderData);

      if (result.success) {
        clearCart();
        setIsCheckout(false);
        setIsCartOpen(false);
        alert(`Order placed successfully! An OTP has been sent to ${deliveryInfo.phone}. Share it only with the delivery partner when they arrive to confirm delivery.`);
        onNavigate('orders');
      } else {
        alert(result.error || 'Failed to place order');
      }
    } catch (error) {
      alert('An error occurred while placing the order');
    }
    setIsLoading(false);
  };

  const sidebarVariants = {
    hidden: { x: '100%' },
    visible: { x: 0 },
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { setIsCartOpen(false); setIsCheckout(false); }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Sidebar */}
          <motion.div
            variants={sidebarVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <ShoppingBag className="w-6 h-6 text-green-600" />
                </motion.div>
                <h2 className="text-xl font-bold text-gray-900">
                  {isCheckout ? 'Checkout' : 'Your Cart'}
                </h2>
              </div>
              <button
                onClick={() => { setIsCartOpen(false); setIsCheckout(false); }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {!isCheckout ? (
                // Cart Items
                cart.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center h-full p-8"
                  >
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="text-6xl mb-4"
                    >
                      🛒
                    </motion.div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Your cart is empty</h3>
                    <p className="text-gray-600 text-center mb-4">
                      Add some delicious items to get started!
                    </p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { setIsCartOpen(false); onNavigate('products'); }}
                      className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold"
                    >
                      Browse Products
                    </motion.button>
                  </motion.div>
                ) : (
                  <div className="p-4 space-y-4">
                    <AnimatePresence>
                      {cart.map((item) => (
                        <motion.div
                          key={item.product._id}
                          layout
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl"
                        >
                          <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center text-3xl">
                            {item.product.emoji}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{item.product.name}</h4>
                            <p className="text-green-600 font-bold">₹{item.product.price.toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateQuantity(item.product._id, item.quantity - 1)}
                              className="p-1 bg-white rounded-full shadow hover:bg-gray-100"
                            >
                              <Minus className="w-4 h-4" />
                            </motion.button>
                            <span className="w-8 text-center font-semibold">{item.quantity}</span>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateQuantity(item.product._id, item.quantity + 1)}
                              className="p-1 bg-white rounded-full shadow hover:bg-gray-100"
                            >
                              <Plus className="w-4 h-4" />
                            </motion.button>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => removeFromCart(item.product._id)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-full"
                          >
                            <Trash2 className="w-5 h-5" />
                          </motion.button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )
              ) : (
                // Checkout Form
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-green-600 mb-4">
                    <Truck className="w-5 h-5" />
                    <span className="font-semibold">Delivery Information</span>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={deliveryInfo.name}
                      onChange={(e) => setDeliveryInfo({ ...deliveryInfo, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={deliveryInfo.phone}
                      onChange={(e) => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deliveryInfo.address}
                        onChange={(e) => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        required
                      />
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={getCurrentLocation}
                        disabled={isGettingLocation}
                        className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                        title="Use my current location"
                      >
                        {isGettingLocation ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <MapPin className="w-5 h-5" />
                        )}
                      </motion.button>
                    </div>
                    {locationStatus && (
                      <p className={`text-sm mt-1 ${locationStatus.includes('Error') ? 'text-red-500' : 'text-green-600'}`}>
                        {locationStatus}
                      </p>
                    )}
                    {deliveryInfo.lat && deliveryInfo.lng && (
                      <p className="text-xs text-gray-500 mt-1">
                        Coordinates: {deliveryInfo.lat.toFixed(6)}, {deliveryInfo.lng.toFixed(6)}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                      <input
                        type="text"
                        value={deliveryInfo.city}
                        onChange={(e) => setDeliveryInfo({ ...deliveryInfo, city: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                      <input
                        type="text"
                        value={deliveryInfo.zip}
                        onChange={(e) => setDeliveryInfo({ ...deliveryInfo, zip: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Notes (Optional)</label>
                    <textarea
                      value={deliveryInfo.notes}
                      onChange={(e) => setDeliveryInfo({ ...deliveryInfo, notes: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      rows={3}
                      placeholder="Any special instructions..."
                    />
                  </div>

                  <div className="flex items-center gap-2 text-green-600 mt-6">
                    <CreditCard className="w-5 h-5" />
                    <span className="font-semibold">Payment Method</span>
                  </div>
                  <div className="space-y-3">
                    <label className={`flex items-center gap-3 cursor-pointer p-4 rounded-lg border-2 transition-colors ${paymentMethod === 'cod' ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300'}`}>
                      <input 
                        type="radio" 
                        name="payment" 
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="w-4 h-4 text-green-600" 
                      />
                      <div className="flex-1">
                        <span className="font-medium block">Cash on Delivery</span>
                        <span className="text-sm text-gray-500">Pay when you receive your order</span>
                      </div>
                      <span className="text-2xl">💵</span>
                    </label>
                    <label className={`flex items-center gap-3 cursor-pointer p-4 rounded-lg border-2 transition-colors ${paymentMethod === 'paypal' ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300'}`}>
                      <input 
                        type="radio" 
                        name="payment" 
                        value="paypal"
                        checked={paymentMethod === 'paypal'}
                        onChange={() => setPaymentMethod('paypal')}
                        className="w-4 h-4 text-green-600" 
                      />
                      <div className="flex-1">
                        <span className="font-medium block">Pay with PayPal</span>
                        <span className="text-sm text-gray-500">Secure online payment</span>
                      </div>
                      <span className="text-2xl">💳</span>
                    </label>
                  </div>
                  {paymentMethod === 'paypal' && (
                    <div className="mt-4">
                      <p className="text-sm text-blue-700 mb-3">
                        Complete your payment with PayPal:
                      </p>
                      <p className="text-xs text-gray-500 mb-2">
                        (PayPal will process in USD at approx. rate: 1 USD = 83 INR)
                      </p>
                                            <PayPalScriptProvider options={{ 
                                              clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || 'test',
                                              currency: 'USD'
                                            }}>
                                              <PayPalButtons
                                                style={{ layout: 'vertical', color: 'blue', shape: 'rect', label: 'paypal' }}
                                                disabled={!deliveryInfo.name || !deliveryInfo.phone || !deliveryInfo.address || !deliveryInfo.city || !deliveryInfo.zip}
                                                createOrder={(_data, actions) => {
                                                  // Convert INR to USD (approximate rate: 1 USD = 83 INR)
                                                  const usdAmount = (cartTotal / 83).toFixed(2);
                                                  return actions.order.create({
                                                    intent: 'CAPTURE',
                                                    purchase_units: [{
                                                      amount: {
                                                        currency_code: 'USD',
                                                        value: usdAmount,
                                                      },
                                                      description: `FreshMart Order - ${cart.length} items (₹${cartTotal.toFixed(2)} INR)`,
                                                    }],
                                                  });
                                                }}
                          onApprove={async (_data, actions) => {
                            if (!actions.order) return;
                            const details = await actions.order.capture();
                            
                            // Create order in our system after PayPal payment
                            const orderData = {
                              items: cart.map(item => ({
                                product: item.product._id,
                                name: item.product.name,
                                price: item.product.price,
                                quantity: item.quantity,
                              })),
                              total: cartTotal,
                              deliveryName: deliveryInfo.name,
                              deliveryPhone: deliveryInfo.phone,
                              deliveryAddress: deliveryInfo.address,
                              deliveryCity: deliveryInfo.city,
                              deliveryZip: deliveryInfo.zip,
                              deliveryNotes: deliveryInfo.notes,
                              deliveryLat: deliveryInfo.lat,
                              deliveryLng: deliveryInfo.lng,
                              paymentMethod: 'paypal',
                              paymentResult: {
                                id: details.id,
                                status: details.status,
                                payer: details.payer,
                              },
                            };

                            const result = await ordersApi.create(orderData);
                            if (result.success) {
                              clearCart();
                              setIsCheckout(false);
                              setIsCartOpen(false);
                              alert(`Order placed successfully! An OTP has been sent to ${deliveryInfo.phone}. Share it only with the delivery partner when they arrive to confirm delivery.`);
                              onNavigate('orders');
                            } else {
                              alert(result.error || 'Failed to place order');
                            }
                          }}
                          onError={(err) => {
                            console.error('PayPal Error:', err);
                            alert('PayPal payment failed. Please try again.');
                          }}
                        />
                      </PayPalScriptProvider>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t p-6 space-y-4 bg-gray-50">
                <div className="space-y-2">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                                      <span>₹{cartTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-600">
                                      <span>Delivery</span>
                                      <span className="text-green-600 font-medium">FREE</span>
                                    </div>
                                    <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t">
                                      <span>Total</span>
                                      <span>₹{cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                {!isCheckout ? (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleCheckout}
                    className="w-full bg-gradient-to-r from-green-600 to-green-500 text-white py-4 rounded-xl font-semibold shadow-lg"
                  >
                    Proceed to Checkout
                  </motion.button>
                ) : (
                  <div className="space-y-3">
                    {paymentMethod === 'cod' && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handlePlaceOrder}
                        disabled={isLoading || !deliveryInfo.name || !deliveryInfo.phone || !deliveryInfo.address || !deliveryInfo.city || !deliveryInfo.zip}
                        className="w-full bg-gradient-to-r from-green-600 to-green-500 text-white py-4 rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isLoading ? 'Placing Order...' : 'Place Order'}
                      </motion.button>
                    )}
                    <button
                      onClick={() => setIsCheckout(false)}
                      className="w-full py-3 text-gray-600 font-medium hover:text-gray-900"
                    >
                      Back to Cart
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CartSidebar;
