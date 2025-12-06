import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './components/Toast';
import Header from './components/Header';
import Footer from './components/Footer';
import CartSidebar from './components/CartSidebar';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import OrdersPage from './pages/OrdersPage';
import TrackDeliveryPage from './pages/TrackDeliveryPage';
import AdminDashboard from './pages/AdminDashboard';
import DeliveryDashboard from './pages/DeliveryDashboard';

type PageType = 'home' | 'products' | 'orders' | 'track' | 'admin' | 'delivery';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<PageType>('home');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { user, isAdmin, isDelivery } = useAuth();

  const handleNavigate = (page: string) => {
    if (page === 'orders' || page === 'track' || page === 'admin' || page === 'delivery') {
      if (!user) {
        setShowAuthModal(true);
        return;
      }
    }
    if (page === 'admin' && !isAdmin) {
      return;
    }
    if (page === 'delivery' && !isDelivery) {
      return;
    }
    setCurrentPage(page as PageType);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} />;
      case 'products':
        return <ProductsPage />;
      case 'orders':
        return user ? <OrdersPage onNavigate={handleNavigate} /> : <HomePage onNavigate={handleNavigate} />;
      case 'track':
        return user ? <TrackDeliveryPage /> : <HomePage onNavigate={handleNavigate} />;
      case 'admin':
        return isAdmin ? <AdminDashboard /> : <HomePage onNavigate={handleNavigate} />;
      case 'delivery':
        return isDelivery ? <DeliveryDashboard /> : <HomePage onNavigate={handleNavigate} />;
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header 
        onNavigate={handleNavigate} 
        currentPage={currentPage}
        onShowLogin={() => setShowAuthModal(true)}
      />
      
      <main className="flex-1">
        {renderPage()}
      </main>
      
      <Footer />
      
      <CartSidebar 
        onShowLogin={() => setShowAuthModal(true)}
        onNavigate={handleNavigate}
      />
      
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <CartProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </CartProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
