import { AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import styles from './StockConflictModal.module.css';

export function StockConflictModal() {
  const pendingZoneSwitch = useAppStore((s) => s.pendingZoneSwitch);
  const dismissZoneSwitch = useAppStore((s) => s.dismissZoneSwitch);
  const confirmZoneSwitchAutoAdjust = useAppStore(
    (s) => s.confirmZoneSwitchAutoAdjust
  );

  if (!pendingZoneSwitch) return null;

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="zone-conflict-title"
      onClick={dismissZoneSwitch}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <AlertTriangle size={20} className={styles.warnIcon} />
            <h2 id="zone-conflict-title" className={styles.title}>
              Cart Stock Differs at {pendingZoneSwitch.targetStoreName}
            </h2>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={dismissZoneSwitch}
            aria-label="Cancel zone switch"
          >
            <X size={16} />
          </button>
        </div>

        <p className={styles.copy}>
          Pin code <strong>{pendingZoneSwitch.targetPinCode}</strong> is served by{' '}
          <strong>{pendingZoneSwitch.targetStoreName}</strong>, where the following cart
          items have lower or zero stock:
        </p>

        <ul className={styles.list}>
          {pendingZoneSwitch.conflicts.map((c) => (
            <li key={c.variantId} className={styles.listItem}>
              <span>
                <strong>{c.productName}</strong> ({c.variantLabel})
              </span>
              <span className="tabular-nums">
                In cart: {c.requestedQty} → Available:{' '}
                <strong>{c.availableQty}</strong>
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={dismissZoneSwitch}
          >
            Keep Current Zone
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={confirmZoneSwitchAutoAdjust}
          >
            Switch Zone &amp; Adjust Cart
          </button>
        </div>
      </div>
    </div>
  );
}
