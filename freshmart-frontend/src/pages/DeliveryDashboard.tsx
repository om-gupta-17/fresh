import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, MapPin, Phone, User, Truck, CheckCircle, 
  Navigation, RefreshCw, Key, Loader2, Radio, MapPinned
} from 'lucide-react';
import { Order } from '../types';
import { ordersApi } from '../services/api';
import { useSocket } from '../context/SocketContext';

const DeliveryDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'out_for_delivery' | 'delivered'>('all');
  const [otpData, setOtpData] = useState<{ [orderId: string]: { otp: string; expiresAt: string; loading: boolean; error: string } }>({});
  const [otpInput, setOtpInput] = useState<{ [orderId: string]: string }>({});
  const [verifyingOtp, setVerifyingOtp] = useState<{ [orderId: string]: boolean }>({});
  const [locationSharing, setLocationSharing] = useState<{ [orderId: string]: boolean }>({});
  const [locationWatchIds, setLocationWatchIds] = useState<{ [orderId: string]: number }>({});
  const { socket } = useSocket();

  const fetchOrders = async () => {
    setIsLoading(true);
    const result = await ordersApi.getDeliveryOrders();
    if (result.success && result.data) {
      setOrders(result.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    return () => {
      Object.values(locationWatchIds).forEach(watchId => {
        navigator.geolocation.clearWatch(watchId);
      });
    };
  }, [locationWatchIds]);

  const handleUpdateStatus = async (orderId: string, status: string) => {
    const result = await ordersApi.updateDeliveryStatus(orderId, status);
    if (result.success) {
      fetchOrders();
    }
  };

  const handleGenerateOtp = async (orderId: string) => {
    setOtpData(prev => ({ ...prev, [orderId]: { otp: '', expiresAt: '', loading: true, error: '' } }));
    
    try {
      const result = await ordersApi.generateOtp(orderId);
      if (result.success && result.data) {
        setOtpData(prev => ({
          ...prev,
          [orderId]: {
            otp: result.data?.otp || '',
            expiresAt: result.data?.expiresAt || '',
            loading: false,
            error: ''
          }
        }));
      } else {
        setOtpData(prev => ({
          ...prev,
          [orderId]: { otp: '', expiresAt: '', loading: false, error: 'Failed to generate OTP' }
        }));
      }
    } catch {
      setOtpData(prev => ({
        ...prev,
        [orderId]: { otp: '', expiresAt: '', loading: false, error: 'Failed to generate OTP' }
      }));
    }
  };

  const handleVerifyOtp = async (orderId: string) => {
    const otp = otpInput[orderId];
    if (!otp || otp.length !== 6) {
      alert('Please enter a valid 6-digit OTP');
      return;
    }

    setVerifyingOtp(prev => ({ ...prev, [orderId]: true }));
    
    try {
      const result = await ordersApi.verifyOtp(orderId, otp);
      if (result.success) {
        alert('OTP verified! Order marked as delivered.');
        stopLocationSharing(orderId);
        fetchOrders();
      } else {
        alert(result.error || 'Invalid OTP');
      }
    } catch {
      alert('Failed to verify OTP');
    }
    
    setVerifyingOtp(prev => ({ ...prev, [orderId]: false }));
  };

  const startLocationSharing = useCallback((orderId: string, userId: string) => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          await ordersApi.updateDeliveryLocation(orderId, latitude, longitude);
        } catch (e) {
          console.error('Failed to update location via API:', e);
        }
        
        if (socket) {
          socket.emit('deliveryLocationUpdate', {
            orderId,
            lat: latitude,
            lng: longitude,
            userId
          });
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        alert('Location error: ' + error.message);
        setLocationSharing(prev => ({ ...prev, [orderId]: false }));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );

    setLocationWatchIds(prev => ({ ...prev, [orderId]: watchId }));
    setLocationSharing(prev => ({ ...prev, [orderId]: true }));
  }, [socket]);

  const stopLocationSharing = useCallback((orderId: string) => {
    const watchId = locationWatchIds[orderId];
    if (watchId !== undefined) {
      navigator.geolocation.clearWatch(watchId);
      setLocationWatchIds(prev => {
        const newIds = { ...prev };
        delete newIds[orderId];
        return newIds;
      });
    }
    setLocationSharing(prev => ({ ...prev, [orderId]: false }));
  }, [locationWatchIds]);

  const filteredOrders = orders.filter(order => {
    if (activeFilter === 'all') return true;
    return order.status === activeFilter;
  });

  const stats = [
    { label: 'Total Assigned', value: orders.length, color: 'bg-blue-500' },
    { label: 'Pending Pickup', value: orders.filter(o => o.status === 'processing').length, color: 'bg-amber-500' },
    { label: 'Out for Delivery', value: orders.filter(o => o.status === 'out_for_delivery').length, color: 'bg-purple-500' },
    { label: 'Delivered Today', value: orders.filter(o => o.status === 'delivered').length, color: 'bg-green-500' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing': return 'bg-amber-100 text-amber-700';
      case 'out_for_delivery': return 'bg-purple-100 text-purple-700';
      case 'delivered': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatStatus = (status: string) => status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  const getNextStatus = (currentStatus: string) => {
    switch (currentStatus) {
      case 'pending': return 'processing';
      case 'processing': return 'out_for_delivery';
      default: return null;
    }
  };

  const getNextStatusLabel = (currentStatus: string) => {
    switch (currentStatus) {
      case 'pending': return 'Start Processing';
      case 'processing': return 'Start Delivery';
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Delivery Dashboard</h1>
            <p className="text-gray-600">Manage your assigned deliveries</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05, rotate: 180 }}
            whileTap={{ scale: 0.95 }}
            onClick={fetchOrders}
            className="p-3 bg-white rounded-full shadow-md hover:shadow-lg transition-shadow"
          >
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white rounded-2xl shadow-md p-6"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { id: 'all', label: 'All Orders' },
            { id: 'processing', label: 'Pending Pickup' },
            { id: 'out_for_delivery', label: 'Out for Delivery' },
            { id: 'delivered', label: 'Delivered' },
          ].map((filter) => (
            <motion.button
              key={filter.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveFilter(filter.id as typeof activeFilter)}
              className={`px-6 py-3 rounded-xl font-medium whitespace-nowrap transition-all ${
                activeFilter === filter.id
                  ? 'bg-green-600 text-white shadow-lg'
                  : 'bg-white text-gray-700 shadow hover:shadow-md'
              }`}
            >
              {filter.label}
            </motion.button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-48 animate-pulse" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16 bg-white rounded-2xl shadow-md"
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-6xl mb-4"
            >
              🚚
            </motion.div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600">
              {activeFilter === 'all' 
                ? "You don't have any assigned orders yet."
                : `No orders with status "${formatStatus(activeFilter)}".`}
            </p>
          </motion.div>
        ) : (
          <motion.div className="space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <AnimatePresence>
              {filteredOrders.map((order, index) => (
                <motion.div
                  key={order._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -4, boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
                  className="bg-white rounded-2xl shadow-md overflow-hidden"
                >
                  <div className="p-6 border-b bg-gradient-to-r from-gray-50 to-white">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                          <Package className="w-6 h-6 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{order.orderNumber}</h3>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                            {formatStatus(order.status)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">₹{order.total.toFixed(2)}</p>
                        <p className="text-sm text-gray-500">{order.items.length} items</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          Customer Details
                        </h4>
                        <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                          <p className="font-medium text-gray-900">{order.deliveryName}</p>
                          <p className="text-gray-600 flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            {order.deliveryPhone}
                          </p>
                          <p className="text-gray-600 flex items-start gap-2">
                            <MapPin className="w-4 h-4 mt-0.5" />
                            <span>
                              {order.deliveryAddress}<br />
                              {order.deliveryCity}, {order.deliveryZip}
                            </span>
                          </p>
                          {order.deliveryLat && order.deliveryLng && (
                            <p className="text-xs text-blue-600 flex items-center gap-1">
                              <MapPinned className="w-3 h-3" />
                              GPS: {order.deliveryLat.toFixed(4)}, {order.deliveryLng.toFixed(4)}
                            </p>
                          )}
                          {order.deliveryNotes && (
                            <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                              Note: {order.deliveryNotes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                          <Package className="w-4 h-4 text-gray-400" />
                          Order Items
                        </h4>
                        <div className="bg-gray-50 rounded-lg p-4 space-y-2 max-h-40 overflow-y-auto">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center">
                              <span className="text-gray-700">{item.name}</span>
                              <span className="text-gray-500">x{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {order.status === 'out_for_delivery' && (
                      <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <h4 className="font-semibold text-blue-800 flex items-center gap-2 mb-3">
                          <Radio className="w-4 h-4" />
                          Live Location Sharing
                        </h4>
                        <div className="flex items-center gap-4">
                          {locationSharing[order._id] ? (
                            <>
                              <div className="flex items-center gap-2 text-green-600">
                                <span className="relative flex h-3 w-3">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                </span>
                                <span className="font-medium">Sharing location...</span>
                              </div>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => stopLocationSharing(order._id)}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium text-sm"
                              >
                                Stop Sharing
                              </motion.button>
                            </>
                          ) : (
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => startLocationSharing(order._id, typeof order.user === 'string' ? order.user : order.user?._id || '')}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm"
                            >
                              <MapPin className="w-4 h-4" />
                              Start Sharing Location
                            </motion.button>
                          )}
                        </div>
                        <p className="text-xs text-blue-600 mt-2">
                          Customer can see your live location while delivering
                        </p>
                      </div>
                    )}

                    {order.status === 'out_for_delivery' && (
                      <div className="mt-4 p-4 bg-amber-50 rounded-xl border border-amber-200">
                        <h4 className="font-semibold text-amber-800 flex items-center gap-2 mb-3">
                          <Key className="w-4 h-4" />
                          Delivery Verification (OTP)
                        </h4>
                        
                        <div className="space-y-3">
                          <p className="text-sm text-amber-700 bg-amber-100 px-3 py-2 rounded-lg">
                            OTP was sent to customer's phone ({order.deliveryPhone}) when order was placed. 
                            Ask customer for the OTP to complete delivery.
                          </p>
                          
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={6}
                              placeholder="Enter OTP from customer"
                              value={otpInput[order._id] || ''}
                              onChange={(e) => setOtpInput(prev => ({ ...prev, [order._id]: e.target.value.replace(/\D/g, '') }))}
                              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent font-mono text-lg tracking-widest"
                            />
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleVerifyOtp(order._id)}
                              disabled={verifyingOtp[order._id] || !otpInput[order._id] || otpInput[order._id].length !== 6}
                              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium disabled:opacity-50"
                            >
                              {verifyingOtp[order._id] ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle className="w-4 h-4" />
                              )}
                              Verify & Deliver
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    )}

                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                      <div className="mt-6 flex flex-wrap gap-3">
                        {getNextStatus(order.status) && (
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleUpdateStatus(order._id, getNextStatus(order.status)!)}
                            className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
                          >
                            <Truck className="w-5 h-5" />
                            {getNextStatusLabel(order.status)}
                          </motion.button>
                        )}
                        <motion.a
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          href={order.deliveryLat && order.deliveryLng 
                            ? `https://maps.google.com/?q=${order.deliveryLat},${order.deliveryLng}`
                            : `https://maps.google.com/?q=${encodeURIComponent(order.deliveryAddress + ', ' + order.deliveryCity)}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
                        >
                          <Navigation className="w-5 h-5" />
                          Navigate
                        </motion.a>
                        <motion.a
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          href={`tel:${order.deliveryPhone}`}
                          className="flex items-center gap-2 bg-gray-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
                        >
                          <Phone className="w-5 h-5" />
                          Call Customer
                        </motion.a>
                      </div>
                    )}

                    {order.status === 'delivered' && (
                      <div className="mt-6 flex items-center gap-2 text-green-600 bg-green-50 px-4 py-3 rounded-xl">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">
                          Order delivered successfully!
                          {order.otpVerified && ' (OTP Verified)'}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default DeliveryDashboard;
