import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { StockConflictModal } from './components/cart/StockConflictModal';
import { ProductModal } from './components/catalog/ProductModal';
import { ToastStack } from './components/common/ToastStack';
import { Header } from './components/layout/Header';
import { MobileCartBar } from './components/layout/MobileCartBar';
import { PinCodeModal } from './components/location/PinCodeModal';
import { AdminPage } from './pages/AdminPage';
import { CategoryPage } from './pages/CategoryPage';
import { HomePage } from './pages/HomePage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { subscribeStateSync } from './store/sync';
import { STORAGE_KEY, useAppStore } from './store/useAppStore';

export function App() {
  useEffect(() => {
    return subscribeStateSync(STORAGE_KEY, () => {
      void useAppStore.persist.rehydrate();
    });
  }, []);

  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/category/:slug" element={<CategoryPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:orderId" element={<OrderTrackingPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <MobileCartBar />
      <PinCodeModal />
      <ProductModal />
      <CartDrawer />
      <CheckoutModal />
      <StockConflictModal />
      <ToastStack />
    </BrowserRouter>
  );
}

export default App;
