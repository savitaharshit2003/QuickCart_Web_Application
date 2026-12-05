import { useState } from 'react';
import { Boxes, ClipboardList, Lock, PackageCheck, RotateCcw } from 'lucide-react';
import { AdminGuard } from '../components/admin/AdminGuard';
import { InventoryManager } from '../components/admin/InventoryManager';
import { OrderQueue } from '../components/admin/OrderQueue';
import { ProductEditor } from '../components/admin/ProductEditor';
import { useAppStore } from '../store/useAppStore';
import styles from './AdminPage.module.css';

type AdminTab = 'products' | 'inventory' | 'orders';

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const orders = useAppStore((s) => s.orders);
  const products = useAppStore((s) => s.products);

  const pendingOrders = orders.filter((o) => o.status !== 'Delivered').length;

  return (
    <AdminGuard>
      {(onLock) => (
        <main className={`container ${styles.page}`}>
          <header className={styles.header}>
            <div>
              <h1 className={styles.title}>Hyperlocal Admin Console</h1>
              <p className={styles.subtitle}>
                Manage catalog SKUs, dark-store stock levels, and live order fulfillment.
              </p>
            </div>
            <div className={styles.headerActions}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetDemoData}
              >
                <RotateCcw size={15} /> Reset Demo Data
              </button>
              <button type="button" className="btn btn-secondary" onClick={onLock}>
                <Lock size={15} /> Lock Session
              </button>
            </div>
          </header>

          <div className={styles.tabs} role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              className={`${styles.tab} ${
                activeTab === 'orders' ? styles.tabActive : ''
              }`}
              onClick={() => setActiveTab('orders')}
            >
              <ClipboardList size={16} />
              <span>Order Queue</span>
              <span className={`${styles.tabBadge} tabular-nums`}>
                {pendingOrders} active
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'inventory'}
              className={`${styles.tab} ${
                activeTab === 'inventory' ? styles.tabActive : ''
              }`}
              onClick={() => setActiveTab('inventory')}
            >
              <Boxes size={16} />
              <span>Dark-Store Inventory</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              className={`${styles.tab} ${
                activeTab === 'products' ? styles.tabActive : ''
              }`}
              onClick={() => setActiveTab('products')}
            >
              <PackageCheck size={16} />
              <span>Products &amp; Variants</span>
              <span className={`${styles.tabBadge} tabular-nums`}>
                {products.length}
              </span>
            </button>
          </div>

          <section className={styles.content}>
            {activeTab === 'orders' && <OrderQueue />}
            {activeTab === 'inventory' && <InventoryManager />}
            {activeTab === 'products' && <ProductEditor />}
          </section>
        </main>
      )}
    </AdminGuard>
  );
}
