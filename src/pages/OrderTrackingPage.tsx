import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { formatINR, ORDER_STATUS_SEQUENCE } from '../store/billing';
import { useAppStore } from '../store/useAppStore';
import { ProductThumb } from '../components/common/ProductThumb';
import styles from './OrderTrackingPage.module.css';

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const orders = useAppStore((s) => s.orders);
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <main className={`container ${styles.page}`}>
        <div className={styles.notFound}>
          <h1>Order not found</h1>
          <p>We could not find an order with ID {orderId}.</p>
          <Link to="/orders" className="btn btn-primary">
            View All Orders
          </Link>
        </div>
      </main>
    );
  }

  const activeIdx = ORDER_STATUS_SEQUENCE.indexOf(order.status);

  return (
    <main className={`container ${styles.page}`}>
      <div className={styles.topLinks}>
        <Link to="/orders" className={styles.backLink}>
          <ArrowLeft size={15} /> Back to Orders
        </Link>
        <Link to="/admin" className={styles.adminHint}>
          <ShieldCheck size={14} /> Advance status in Admin Console
        </Link>
      </div>

      <section className={styles.heroBanner}>
        <div>
          <div className={styles.orderIdRow}>
            <span className={`${styles.orderTag} tabular-nums`}>Order {order.id}</span>
            <span className={styles.storeTag}>
              <Store size={13} /> {order.darkStoreName}
            </span>
          </div>
          <h1 className={styles.statusHeading}>
            {order.status === 'Delivered'
              ? 'Order Delivered!'
              : order.status === 'Out for Delivery'
              ? `Arriving in ~${Math.max(2, Math.round(order.etaMinutes / 2))} mins`
              : `Delivering in ${order.etaMinutes} mins`}
          </h1>
          <p className={styles.statusSub}>
            {order.statusTimeline[order.statusTimeline.length - 1]?.note}
          </p>
        </div>

        <div className={styles.riderCard}>
          <div className={styles.riderAvatar}>
            <User size={18} />
          </div>
          <div>
            <div className={styles.riderLabel}>Delivery Partner</div>
            <div className={styles.riderName}>{order.riderName}</div>
            <div className={`${styles.riderPhone} tabular-nums`}>
              <Phone size={11} /> {order.riderPhone}
            </div>
          </div>
        </div>
      </section>

      <div className={styles.grid}>
        <section className={styles.trackerCard} aria-label="Live order status">
          <h2 className={styles.cardTitle}>Live Status Progression</h2>
          <div className={styles.stepper}>
            {ORDER_STATUS_SEQUENCE.map((stage, idx) => {
              const event = order.statusTimeline.find((e) => e.status === stage);
              const isCompleted = idx <= activeIdx;
              const isCurrent = idx === activeIdx && order.status !== 'Delivered';

              return (
                <div
                  key={stage}
                  className={`${styles.step} ${
                    isCompleted ? styles.stepDone : styles.stepPending
                  }`}
                >
                  <div className={styles.stepRail}>
                    <div
                      className={`${styles.stepDot} ${
                        isCurrent ? styles.stepDotPulse : ''
                      }`}
                    >
                      {stage === 'Placed' && <Clock size={14} />}
                      {stage === 'Packed' && <Package size={14} />}
                      {stage === 'Out for Delivery' && <Truck size={14} />}
                      {stage === 'Delivered' && <CheckCircle2 size={14} />}
                    </div>
                    {idx < ORDER_STATUS_SEQUENCE.length - 1 && (
                      <div
                        className={`${styles.stepLine} ${
                          idx < activeIdx ? styles.stepLineDone : ''
                        }`}
                      />
                    )}
                  </div>

                  <div className={styles.stepBody}>
                    <div className={styles.stepTop}>
                      <span className={styles.stepTitle}>{stage}</span>
                      {event && (
                        <span className={`${styles.stepTime} tabular-nums`}>
                          {new Date(event.timestamp).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                    <p className={styles.stepNote}>
                      {event ? event.note : 'Pending stage'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className={styles.rightCol}>
          <section className={styles.infoCard}>
            <h2 className={styles.cardTitle}>
              <MapPin size={16} /> Delivery Address
            </h2>
            <div className={styles.addrLabel}>{order.address.label}</div>
            <div className={styles.addrText}>{order.address.line1}</div>
            <div className={styles.addrMeta}>
              {order.address.recipientName} · +91 {order.address.phone} · Pin{' '}
              {order.address.pinCode}
            </div>
          </section>

          <section className={styles.infoCard}>
            <h2 className={styles.cardTitle}>Itemized Bill &amp; Summary</h2>
            <div className={styles.itemsList}>
              {order.items.map((item) => (
                <div key={item.variantId} className={styles.itemRow}>
                  <div className={styles.itemThumb}>
                    <ProductThumb
                      emoji={item.emoji}
                      imageUrl={item.imageUrl}
                      alt={item.productName}
                      size="sm"
                    />
                  </div>
                  <div className={styles.itemCopy}>
                    <div className={styles.itemName}>{item.productName}</div>
                    <div className={styles.itemMeta}>
                      {item.variantLabel} × {item.quantity}
                    </div>
                  </div>
                  <div className={`${styles.itemPrice} tabular-nums`}>
                    {formatINR(item.offerPrice * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.billBox}>
              <div className={styles.billRow}>
                <span>Items Total</span>
                <span className="tabular-nums">
                  {formatINR(order.bill.itemOfferTotal)}
                </span>
              </div>
              <div className={styles.billRow}>
                <span>Delivery Fee</span>
                <span className="tabular-nums">
                  {order.bill.deliveryFee === 0
                    ? 'FREE'
                    : formatINR(order.bill.deliveryFee)}
                </span>
              </div>
              <div className={styles.billRow}>
                <span>Handling Fee</span>
                <span className="tabular-nums">
                  {formatINR(order.bill.handlingFee)}
                </span>
              </div>
              {order.bill.couponDiscount > 0 && (
                <div className={`${styles.billRow} ${styles.discountRow}`}>
                  <span>Coupon ({order.bill.couponCode})</span>
                  <span className="tabular-nums">
                    -{formatINR(order.bill.couponDiscount)}
                  </span>
                </div>
              )}
              <div className={styles.billTotal}>
                <span>Total Paid</span>
                <span className="tabular-nums">
                  {formatINR(order.bill.grandTotal)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
