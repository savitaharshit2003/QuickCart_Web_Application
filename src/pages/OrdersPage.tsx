import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Package, Store, Truck } from 'lucide-react';
import { formatINR } from '../store/billing';
import { useAppStore } from '../store/useAppStore';
import type { OrderStatus } from '../types/domain';
import styles from './OrdersPage.module.css';

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Placed':
      return styles.statusPlaced;
    case 'Packed':
      return styles.statusPacked;
    case 'Out for Delivery':
      return styles.statusOut;
    case 'Delivered':
      return styles.statusDelivered;
  }
}

function getStatusIcon(status: OrderStatus) {
  switch (status) {
    case 'Placed':
      return <Clock size={13} />;
    case 'Packed':
      return <Package size={13} />;
    case 'Out for Delivery':
      return <Truck size={13} />;
    case 'Delivered':
      return <CheckCircle2 size={13} />;
  }
}

export function OrdersPage() {
  const orders = useAppStore((s) => s.orders);

  return (
    <main className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Your Orders</h1>
          <p className={styles.subtitle}>
            Track active deliveries and view itemized receipts from your dark stores.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Continue Shopping
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className={styles.empty}>
          <Package size={40} />
          <h2>No orders yet</h2>
          <p>Place an order from the storefront to track live delivery progress.</p>
          <Link to="/" className="btn btn-primary">
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className={styles.list}>
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className={styles.orderCard}
            >
              <div className={styles.cardTop}>
                <div className={styles.idGroup}>
                  <span className={`${styles.orderId} tabular-nums`}>{order.id}</span>
                  <span className={styles.dot}>·</span>
                  <span className={styles.date}>
                    {new Date(order.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>

                <span className={`${styles.statusPill} ${getStatusBadgeClass(order.status)}`}>
                  {getStatusIcon(order.status)}
                  <span>{order.status}</span>
                </span>
              </div>

              <div className={styles.storeLine}>
                <Store size={14} />
                <span>{order.darkStoreName}</span>
                <span>·</span>
                <span>
                  Deliver to {order.address.label} ({order.address.pinCode})
                </span>
              </div>

              <div className={styles.itemsPreview}>
                {order.items.slice(0, 4).map((item) => (
                  <span key={item.variantId} className={styles.itemChip}>
                    <span>{item.emoji}</span>
                    <span>
                      {item.productName} ({item.variantLabel}) × {item.quantity}
                    </span>
                  </span>
                ))}
                {order.items.length > 4 && (
                  <span className={styles.moreChip}>
                    +{order.items.length - 4} more
                  </span>
                )}
              </div>

              <div className={styles.cardBottom}>
                <div className={styles.totalGroup}>
                  <span className={`${styles.totalPaid} tabular-nums`}>
                    Total: {formatINR(order.bill.grandTotal)}
                  </span>
                  {order.bill.totalSavings > 0 && (
                    <span className={`${styles.savedTag} tabular-nums`}>
                      Saved {formatINR(order.bill.totalSavings)}
                    </span>
                  )}
                </div>
                <span className={styles.trackCta}>
                  {order.status === 'Delivered' ? 'View Receipt' : 'Track Live'}{' '}
                  <ArrowRight size={15} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
