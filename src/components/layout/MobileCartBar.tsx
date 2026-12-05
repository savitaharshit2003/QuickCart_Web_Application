import { ArrowRight, ShoppingBag } from 'lucide-react';
import { calculateBill, formatINR, resolveDarkStoreByPin } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import styles from './MobileCartBar.module.css';

export function MobileCartBar() {
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const products = useAppStore((s) => s.products);
  const cart = useAppStore((s) => s.cart);
  const appliedCouponCode = useAppStore((s) => s.appliedCouponCode);
  const setCartOpen = useAppStore((s) => s.setCartOpen);

  const items = Object.values(cart);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  if (totalCount === 0) return null;

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const bill = calculateBill(items, products, darkStore, appliedCouponCode);

  return (
    <div className={styles.barWrap}>
      <button
        type="button"
        className={styles.bar}
        onClick={() => setCartOpen(true)}
        aria-label={`View cart, ${totalCount} items, total ${formatINR(bill.grandTotal)}`}
      >
        <div className={styles.left}>
          <ShoppingBag size={18} />
          <div className="tabular-nums">
            <span className={styles.count}>
              {totalCount} {totalCount === 1 ? 'ITEM' : 'ITEMS'}
            </span>
            <span className={styles.dot}>·</span>
            <span className={styles.total}>{formatINR(bill.grandTotal)}</span>
          </div>
        </div>
        <span className={styles.cta}>
          View Cart <ArrowRight size={16} />
        </span>
      </button>
    </div>
  );
}
