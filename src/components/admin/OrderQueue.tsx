import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ExternalLink, Store } from 'lucide-react';
import { formatINR, getNextOrderStatus, ORDER_STATUS_SEQUENCE } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import type { OrderStatus } from '../../types/domain';
import styles from './AdminTabs.module.css';

export function OrderQueue() {
  const orders = useAppStore((s) => s.orders);
  const advanceOrderStatus = useAppStore((s) => s.advanceOrderStatus);
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');

  const filtered = orders.filter((o) =>
    statusFilter === 'ALL' ? true : o.status === statusFilter
  );

  return (
    <div className={styles.panel}>
      <div className={styles.filterPills}>
        <button
          type="button"
          className={`${styles.filterPill} ${
            statusFilter === 'ALL' ? styles.filterPillActive : ''
          }`}
          onClick={() => setStatusFilter('ALL')}
        >
          All ({orders.length})
        </button>
        {ORDER_STATUS_SEQUENCE.map((status) => {
          const count = orders.filter((o) => o.status === status).length;
          return (
            <button
              key={status}
              type="button"
              className={`${styles.filterPill} ${
                statusFilter === status ? styles.filterPillActive : ''
              }`}
              onClick={() => setStatusFilter(status)}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyBox}>No orders in this status queue.</div>
      ) : (
        <div className={styles.orderList}>
          {filtered.map((order) => {
            const nextStatus = getNextOrderStatus(order.status);
            return (
              <div key={order.id} className={styles.orderCard}>
                <div className={styles.orderTop}>
                  <div>
                    <div className={styles.orderTitle}>
                      <span className="tabular-nums">{order.id}</span>
                      <span className={styles.statusChip}>{order.status}</span>
                    </div>
                    <div className={styles.orderMeta}>
                      <Store size={13} />
                      <span>{order.darkStoreName}</span>
                      <span>·</span>
                      <span>
                        {order.address.recipientName} (Pin {order.address.pinCode})
                      </span>
                    </div>
                  </div>

                  <div className={styles.orderRight}>
                    <strong className="tabular-nums">
                      {formatINR(order.bill.grandTotal)}
                    </strong>
                    <Link
                      to={`/orders/${order.id}`}
                      className={styles.trackLink}
                    >
                      Live Tracker <ExternalLink size={12} />
                    </Link>
                  </div>
                </div>

                <div className={styles.orderItems}>
                  {order.items.map((item) => (
                    <span key={item.variantId} className={styles.orderItemTag}>
                      {item.emoji} {item.productName} ({item.variantLabel}) ×{' '}
                      {item.quantity}
                    </span>
                  ))}
                </div>

                <div className={styles.orderActions}>
                  {nextStatus ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => advanceOrderStatus(order.id)}
                    >
                      Advance to {nextStatus} <ArrowRight size={15} />
                    </button>
                  ) : (
                    <span className={styles.completedLabel}>
                      <CheckCircle2 size={15} /> Fulfilled &amp; Delivered
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
