import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Package, Truck, CheckCircle, Clock, Phone, User, Radio } from 'lucide-react';
import { Order } from '../types';
import { ordersApi } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Custom bike icon for delivery boy
const bikeIcon = L.divIcon({
  html: '<div style="font-size: 28px; filter: drop-shadow(2px 2px 2px rgba(0,0,0,0.3));">🏍️</div>',
  className: 'custom-div-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

// Custom house icon for customer location
const houseIcon = L.divIcon({
  html: '<div style="font-size: 28px; filter: drop-shadow(2px 2px 2px rgba(0,0,0,0.3));">🏠</div>',
  className: 'custom-div-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

// Calculate distance between two coordinates using Haversine formula
const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
};

// Format distance for display
const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

const TrackDeliveryPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [deliveryLocation, setDeliveryLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { socket } = useSocket();

  const fetchOrders = async () => {
    const result = await ordersApi.getMyOrders();
    if (result.success && result.data) {
      const activeOrders = result.data.filter(
        o => o.status !== 'delivered' && o.status !== 'cancelled'
      );
      setOrders(activeOrders);
      if (activeOrders.length > 0 && !selectedOrder) {
        setSelectedOrder(activeOrders[0]);
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!socket || !selectedOrder) return;

    const handleLocationUpdate = (data: { orderId: string; lat: number; lng: number }) => {
      if (data.orderId === selectedOrder._id) {
        setDeliveryLocation({ lat: data.lat, lng: data.lng });
      }
    };

    const handleOrderUpdate = (updatedOrder: Order) => {
      if (updatedOrder._id === selectedOrder._id) {
        setSelectedOrder(updatedOrder);
        fetchOrders();
      }
    };

    socket.on('deliveryLocationUpdated', handleLocationUpdate);
    socket.on('orderUpdated', handleOrderUpdate);

    return () => {
      socket.off('deliveryLocationUpdated', handleLocationUpdate);
      socket.off('orderUpdated', handleOrderUpdate);
    };
  }, [socket, selectedOrder]);

  useEffect(() => {
    if (selectedOrder?.currentDeliveryLat && selectedOrder?.currentDeliveryLng) {
      setDeliveryLocation({
        lat: selectedOrder.currentDeliveryLat,
        lng: selectedOrder.currentDeliveryLng
      });
    } else {
      setDeliveryLocation(null);
    }
  }, [selectedOrder]);

  const getStatusStep = (status: string) => {
    switch (status) {
      case 'pending': return 0;
      case 'processing': return 1;
      case 'out_for_delivery': return 2;
      case 'delivered': return 3;
      default: return 0;
    }
  };

  const steps = [
    { id: 'pending', label: 'Order Placed', icon: Package, description: 'Your order has been received' },
    { id: 'processing', label: 'Processing', icon: Clock, description: 'Preparing your items' },
    { id: 'out_for_delivery', label: 'Out for Delivery', icon: Truck, description: 'On the way to you' },
    { id: 'delivered', label: 'Delivered', icon: CheckCircle, description: 'Order completed' },
  ];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTimeRemaining = (estimatedDelivery: string) => {
    const now = new Date();
    const delivery = new Date(estimatedDelivery);
    const diff = delivery.getTime() - now.getTime();
    
    if (diff <= 0) return 'Arriving soon';
    
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes} min`;
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  const openGoogleMaps = () => {
    if (deliveryLocation) {
      window.open(`https://maps.google.com/?q=${deliveryLocation.lat},${deliveryLocation.lng}`, '_blank');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-2xl h-96 animate-pulse" />
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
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
              📍
            </motion.div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No active deliveries</h3>
            <p className="text-gray-600">You don't have any orders being delivered right now.</p>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Track Delivery</h1>
          <p className="text-gray-600">Follow your order in real-time</p>
        </motion.div>

        {orders.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-2 mb-6 overflow-x-auto pb-2"
          >
            {orders.map((order) => (
              <motion.button
                key={order._id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedOrder(order)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                  selectedOrder?._id === order._id
                    ? 'bg-green-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 shadow hover:shadow-md'
                }`}
              >
                {order.orderNumber}
              </motion.button>
            ))}
          </motion.div>
        )}

        {selectedOrder && (
          <motion.div
            key={selectedOrder._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-emerald-500 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold mb-1">{selectedOrder.orderNumber}</h2>
                    <p className="text-green-100">Estimated arrival</p>
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="text-right"
                  >
                    <p className="text-4xl font-bold">{getTimeRemaining(selectedOrder.estimatedDelivery)}</p>
                    <p className="text-green-100 text-sm">{formatDate(selectedOrder.estimatedDelivery)}</p>
                  </motion.div>
                </div>
              </div>

              <div className="p-6">
                <div className="relative">
                  {steps.map((step, index) => {
                    const currentStep = getStatusStep(selectedOrder.status);
                    const isCompleted = index < currentStep;
                    const isCurrent = index === currentStep;

                    return (
                      <div key={step.id} className="flex items-start mb-8 last:mb-0">
                        <div className="relative">
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: index * 0.1 }}
                            className={`w-12 h-12 rounded-full flex items-center justify-center ${
                              isCompleted
                                ? 'bg-green-500 text-white'
                                : isCurrent
                                ? 'bg-green-100 text-green-600 ring-4 ring-green-200'
                                : 'bg-gray-100 text-gray-400'
                            }`}
                          >
                            <step.icon className="w-6 h-6" />
                          </motion.div>
                          {index < steps.length - 1 && (
                            <div
                              className={`absolute left-1/2 top-12 w-0.5 h-8 -translate-x-1/2 ${
                                isCompleted ? 'bg-green-500' : 'bg-gray-200'
                              }`}
                            />
                          )}
                        </div>
                        <div className="ml-4 flex-1">
                          <h3 className={`font-semibold ${isCurrent ? 'text-green-600' : 'text-gray-900'}`}>
                            {step.label}
                          </h3>
                          <p className="text-sm text-gray-500">{step.description}</p>
                          {isCurrent && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="mt-2"
                            >
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-700">
                                <motion.span
                                  animate={{ opacity: [1, 0.5, 1] }}
                                  transition={{ duration: 1.5, repeat: Infinity }}
                                  className="w-2 h-2 bg-green-500 rounded-full mr-2"
                                />
                                In Progress
                              </span>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl shadow-md p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-green-600" />
                  </div>
                  <h3 className="font-bold text-gray-900">Delivery Address</h3>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">{selectedOrder.deliveryName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{selectedOrder.deliveryPhone}</span>
                  </div>
                  <p className="text-gray-600 pl-6">
                    {selectedOrder.deliveryAddress}<br />
                    {selectedOrder.deliveryCity}, {selectedOrder.deliveryZip}
                  </p>
                  {selectedOrder.deliveryNotes && (
                    <p className="text-sm text-gray-500 pl-6 italic">
                      Note: {selectedOrder.deliveryNotes}
                    </p>
                  )}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-2xl shadow-md p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <Package className="w-5 h-5 text-amber-600" />
                  </div>
                  <h3 className="font-bold text-gray-900">Order Summary</h3>
                </div>
                <div className="space-y-3">
                  {selectedOrder.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-gray-700">
                        {item.name} <span className="text-gray-400">x{item.quantity}</span>
                      </span>
                      <span className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-3 mt-3">
                    <div className="flex justify-between items-center font-bold text-lg">
                      <span>Total</span>
                      <span className="text-green-600">₹{selectedOrder.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {selectedOrder.status === 'out_for_delivery' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-2xl shadow-md overflow-hidden"
              >
                <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Radio className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Live Delivery Tracking</h3>
                        <p className="text-sm text-gray-500">Track your delivery in real-time</p>
                      </div>
                    </div>
                    {deliveryLocation && (
                      <div className="flex items-center gap-2 text-green-600">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                        <span className="text-sm font-medium">Live</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6">
                  {deliveryLocation ? (
                    <div className="space-y-4">
                      <div className="rounded-xl overflow-hidden border-2 border-green-200">
                        <MapContainer
                          center={[deliveryLocation.lat, deliveryLocation.lng]}
                          zoom={15}
                          style={{ height: '300px', width: '100%' }}
                          scrollWheelZoom={true}
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                          <Marker position={[deliveryLocation.lat, deliveryLocation.lng]} icon={bikeIcon}>
                            <Popup>
                              <div className="text-center">
                                <span className="font-bold">Delivery Partner</span>
                                <br />
                                <span className="text-sm text-gray-600">On the way to you!</span>
                              </div>
                            </Popup>
                          </Marker>
                          {selectedOrder.deliveryLat && selectedOrder.deliveryLng && (
                            <Marker position={[selectedOrder.deliveryLat, selectedOrder.deliveryLng]} icon={houseIcon}>
                              <Popup>
                                <div className="text-center">
                                  <span className="font-bold">Your Location</span>
                                  <br />
                                  <span className="text-sm text-gray-600">{selectedOrder.deliveryAddress}</span>
                                </div>
                              </Popup>
                            </Marker>
                          )}
                        </MapContainer>
                      </div>
                      <div className="bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-lg font-bold text-gray-900 mb-1">Delivery Partner is on the way!</h4>
                            <p className="text-sm text-gray-600">
                              Live location updates automatically
                            </p>
                          </div>
                          {selectedOrder.deliveryLat && selectedOrder.deliveryLng && (
                            <div className="text-right">
                              <div className="bg-white rounded-lg px-4 py-2 shadow-sm">
                                <p className="text-xs text-gray-500">Distance</p>
                                <p className="text-2xl font-bold text-green-600">
                                  {formatDistance(calculateDistance(
                                    deliveryLocation.lat,
                                    deliveryLocation.lng,
                                    selectedOrder.deliveryLat,
                                    selectedOrder.deliveryLng
                                  ))}
                                </p>
                                <p className="text-xs text-gray-500">away from you</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedOrder.deliveryLat && selectedOrder.deliveryLng ? (
                        <div className="rounded-xl overflow-hidden border-2 border-gray-200">
                          <MapContainer
                            center={[selectedOrder.deliveryLat, selectedOrder.deliveryLng]}
                            zoom={15}
                            style={{ height: '300px', width: '100%' }}
                            scrollWheelZoom={true}
                          >
                            <TileLayer
                              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <Marker position={[selectedOrder.deliveryLat, selectedOrder.deliveryLng]} icon={houseIcon}>
                              <Popup>
                                <div className="text-center">
                                  <span className="font-bold">Your Location</span>
                                  <br />
                                  <span className="text-sm text-gray-600">{selectedOrder.deliveryAddress}</span>
                                </div>
                              </Popup>
                            </Marker>
                          </MapContainer>
                        </div>
                      ) : null}
                      <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl p-6 text-center">
                        <motion.div
                          animate={{ rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-6xl mb-4"
                        >
                          📍
                        </motion.div>
                        <h4 className="text-lg font-bold text-gray-900 mb-2">Waiting for location...</h4>
                        <p className="text-gray-600">
                          The delivery partner will start sharing their location soon.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {selectedOrder.status !== 'out_for_delivery' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl p-8 text-center"
              >
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-6xl mb-4"
                >
                  {selectedOrder.status === 'pending' ? '📦' : '👨‍🍳'}
                </motion.div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {selectedOrder.status === 'pending' ? 'Order Received' : 'Preparing Your Order'}
                </h3>
                <p className="text-gray-600">
                  {selectedOrder.status === 'pending' 
                    ? 'Your order has been received and will be processed soon.'
                    : 'Your items are being prepared. Live tracking will be available once delivery starts.'}
                </p>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default TrackDeliveryPage;
