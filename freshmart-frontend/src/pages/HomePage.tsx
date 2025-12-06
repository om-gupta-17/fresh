import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Truck, MapPin, Zap, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { productsApi } from '../services/api';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';

interface HomePageProps {
  onNavigate: (page: string) => void;
}

const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    const fetchProducts = async () => {
      const result = await productsApi.getAll();
      if (result.success && result.data) {
        setProducts(result.data);
      }
      setIsLoading(false);
    };
    fetchProducts();
  }, []);

  const featuredProducts = products.filter(p => p.featured).slice(0, 6);
  const categories = [
    { id: 'fruits', name: 'Fresh Fruits', emoji: '🍎', color: 'from-green-50 to-green-100' },
    { id: 'vegetables', name: 'Vegetables', emoji: '🥕', color: 'from-orange-50 to-orange-100' },
    { id: 'dairy', name: 'Dairy', emoji: '🥛', color: 'from-yellow-50 to-yellow-100' },
    { id: 'bakery', name: 'Bakery', emoji: '🍞', color: 'from-amber-50 to-amber-100' },
    { id: 'meat', name: 'Meat & Fish', emoji: '🍗', color: 'from-red-50 to-red-100' },
    { id: 'beverages', name: 'Beverages', emoji: '🧃', color: 'from-blue-50 to-blue-100' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring' as const,
        stiffness: 100,
      },
    },
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-green-50 via-green-100 to-emerald-50 py-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <motion.h1
                className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                Fresh Groceries{' '}
                <span className="bg-gradient-to-r from-green-600 to-emerald-500 bg-clip-text text-transparent">
                  Delivered
                </span>{' '}
                to Your Door
              </motion.h1>
              <motion.p
                className="text-xl text-gray-600 mb-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                Shop from our wide selection of fresh produce, pantry staples, and household essentials.
                Get free delivery on orders over ₹500!
              </motion.p>
              <motion.div
                className="flex flex-wrap gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 10px 30px rgba(34, 197, 94, 0.3)' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onNavigate('products')}
                  className="bg-gradient-to-r from-green-600 to-green-500 text-white px-8 py-4 rounded-xl font-semibold flex items-center gap-2 shadow-lg"
                >
                  Shop Now
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onNavigate('track')}
                  className="bg-white text-green-600 px-8 py-4 rounded-xl font-semibold border-2 border-green-600 flex items-center gap-2 shadow-md"
                >
                  Track Delivery
                  <MapPin className="w-5 h-5" />
                </motion.button>
              </motion.div>
            </motion.div>

            <motion.div
              className="relative"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <motion.div
                className="relative w-full h-96 bg-gradient-to-br from-green-200 to-amber-200 rounded-3xl overflow-hidden shadow-2xl"
                animate={{
                  boxShadow: [
                    '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                    '0 25px 50px -12px rgba(34, 197, 94, 0.25)',
                    '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                  ],
                }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    className="text-8xl"
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 4, repeat: Infinity }}
                  >
                    🥗🍎🥕
                  </motion.div>
                </div>
              </motion.div>
              <motion.div
                className="absolute -bottom-6 -right-6 bg-white p-6 rounded-2xl shadow-xl"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.8, type: 'spring' }}
              >
                <motion.div
                  className="text-3xl font-bold text-green-600"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  50%
                </motion.div>
                <div className="text-sm text-gray-600">OFF Today</div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {[
              { icon: Truck, title: 'Free Delivery', desc: 'On all orders over ₹500', color: 'bg-green-100 text-green-600' },
              { icon: MapPin, title: 'Live Tracking', desc: 'Track your delivery in real-time', color: 'bg-blue-100 text-blue-600' },
              { icon: Zap, title: 'Quick Service', desc: '45 minutes or less', color: 'bg-amber-100 text-amber-600' },
            ].map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ y: -5, boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
                className="text-center p-8 rounded-2xl bg-gray-50 transition-all"
              >
                <motion.div
                  className={`w-16 h-16 ${feature.color} rounded-full flex items-center justify-center mx-auto mb-4`}
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                >
                  <feature.icon className="w-8 h-8" />
                </motion.div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Shop by Category</h2>
            <p className="text-gray-600">Browse through our carefully curated categories</p>
          </motion.div>

          <motion.div
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {categories.map((category) => (
              <motion.div
                key={category.id}
                variants={itemVariants}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onNavigate('products')}
                className={`bg-gradient-to-br ${category.color} p-6 rounded-2xl text-center cursor-pointer shadow-md hover:shadow-xl transition-shadow`}
              >
                <motion.div
                  className="text-5xl mb-3"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: Math.random() }}
                >
                  {category.emoji}
                </motion.div>
                <h3 className="font-bold text-gray-900 text-sm">{category.name}</h3>
                <p className="text-xs text-gray-600 mt-1">
                  {products.filter(p => p.category === category.id).length} items
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Featured Products</h2>
            <p className="text-gray-600">Handpicked fresh items just for you</p>
          </motion.div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-gray-100 rounded-xl h-80 animate-pulse" />
              ))}
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {featuredProducts.map((product) => (
                <motion.div key={product._id} variants={itemVariants}>
                  <ProductCard product={product} onAddToCart={() => addToCart(product)} />
                </motion.div>
              ))}
            </motion.div>
          )}

          <motion.div
            className="text-center mt-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('products')}
              className="bg-gradient-to-r from-green-600 to-green-500 text-white px-8 py-4 rounded-xl font-semibold inline-flex items-center gap-2 shadow-lg"
            >
              View All Products
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-green-600 to-emerald-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h2
            className="text-4xl font-bold text-white mb-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            Ready to Start Shopping?
          </motion.h2>
          <motion.p
            className="text-green-100 text-xl mb-8"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            Join thousands of happy customers who trust FreshMart for their daily groceries
          </motion.p>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)' }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('products')}
            className="bg-white text-green-600 px-10 py-4 rounded-xl font-bold text-lg shadow-xl"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            Start Shopping Now
          </motion.button>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
