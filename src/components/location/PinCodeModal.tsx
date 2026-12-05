import { useState } from 'react';
import { CheckCircle2, MapPin, Navigation, Search, X, AlertTriangle } from 'lucide-react';
import { resolveDarkStoreByPin } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import styles from './PinCodeModal.module.css';

export function PinCodeModal() {
  const isOpen = useAppStore((s) => s.isPinModalOpen);
  const setPinModalOpen = useAppStore((s) => s.setPinModalOpen);
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const requestPinCodeChange = useAppStore((s) => s.requestPinCodeChange);

  const [pinInput, setPinInput] = useState(activePinCode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const previewStore =
    /^\d{6}$/.test(pinInput.trim())
      ? resolveDarkStoreByPin(pinInput.trim(), darkStores)
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setErrorMsg('Please enter a valid 6-digit pin code.');
      return;
    }
    setErrorMsg(null);
    const res = requestPinCodeChange(cleaned, 'check');
    if (!res.needsConfirmation) {
      setPinModalOpen(false);
    } else {
      setPinModalOpen(false);
    }
  };

  const handleQuickSelect = (pin: string) => {
    setPinInput(pin);
    setErrorMsg(null);
    requestPinCodeChange(pin, 'check');
    setPinModalOpen(false);
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pincode-modal-title"
      onClick={() => setPinModalOpen(false)}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 id="pincode-modal-title" className={styles.title}>
              Select Delivery Location
            </h2>
            <p className={styles.subtitle}>
              Stock & prices update dynamically based on your nearest dark store.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => setPinModalOpen(false)}
            aria-label="Close location modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputRow}>
            <div className={styles.inputWrap}>
              <Search size={16} className={styles.inputIcon} />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setErrorMsg(null);
                }}
                placeholder="Enter 6-digit pin code (e.g. 560034)"
                className={styles.input}
                aria-label="Delivery pin code"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Check
            </button>
          </div>

          {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

          {/^\d{6}$/.test(pinInput.trim()) && (
            <div
              className={
                previewStore ? styles.previewServiceable : styles.previewUnavailable
              }
            >
              {previewStore ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>
                    Serviceable via <strong>{previewStore.name}</strong> ·{' '}
                    {previewStore.etaMinutes} mins delivery
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle size={16} />
                  <span>
                    Pin code <strong>{pinInput}</strong> is outside our current dark-store
                    radius.
                  </span>
                </>
              )}
            </div>
          )}
        </form>

        <div className={styles.presetsSection}>
          <div className={styles.sectionLabel}>
            <Navigation size={13} />
            <span>Active Hyperlocal Dark Stores</span>
          </div>
          <div className={styles.storeList}>
            {darkStores.map((store) => {
              const primaryPin = store.pinCodes[0];
              const isActive = store.pinCodes.includes(activePinCode);
              return (
                <button
                  key={store.id}
                  type="button"
                  className={`${styles.storeCard} ${isActive ? styles.storeCardActive : ''}`}
                  onClick={() => handleQuickSelect(primaryPin)}
                >
                  <div className={styles.storeMain}>
                    <div className={styles.storeIcon}>
                      <MapPin size={16} />
                    </div>
                    <div className={styles.storeMeta}>
                      <div className={styles.storeName}>
                        {store.name}
                        {isActive && <span className={styles.activeTag}>Active</span>}
                      </div>
                      <div className={styles.storePins}>
                        {store.zoneLabel}, {store.city} · Pins: {store.pinCodes.join(', ')}
                      </div>
                    </div>
                  </div>
                  <span className={`${styles.etaBadge} tabular-nums`}>
                    ⚡ {store.etaMinutes} mins
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.demoRow}>
            <span className={styles.demoLabel}>Edge-case test:</span>
            <button
              type="button"
              className={styles.demoBtn}
              onClick={() => handleQuickSelect('999999')}
            >
              Try Unserviceable Pin (999999)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
