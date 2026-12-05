import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { calculateBill, formatINR, resolveDarkStoreByPin } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import type { Address } from '../../types/domain';
import styles from './CheckoutModal.module.css';

export function CheckoutModal() {
  const navigate = useNavigate();
  const isOpen = useAppStore((s) => s.isCheckoutOpen);
  const setCheckoutOpen = useAppStore((s) => s.setCheckoutOpen);
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const products = useAppStore((s) => s.products);
  const cart = useAppStore((s) => s.cart);
  const appliedCouponCode = useAppStore((s) => s.appliedCouponCode);
  const addresses = useAppStore((s) => s.addresses);
  const selectedAddressId = useAppStore((s) => s.selectedAddressId);
  const checkoutConflicts = useAppStore((s) => s.checkoutConflicts);

  const selectAddress = useAppStore((s) => s.selectAddress);
  const addAddress = useAppStore((s) => s.addAddress);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const requestPinCodeChange = useAppStore((s) => s.requestPinCodeChange);
  const placeOrder = useAppStore((s) => s.placeOrder);
  const updateCartQty = useAppStore((s) => s.updateCartQty);
  const clearCheckoutConflicts = useAppStore((s) => s.clearCheckoutConflicts);

  const [showNewForm, setShowNewForm] = useState(false);
  const [label, setLabel] = useState<Address['label']>('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pinCode, setPinCode] = useState(activePinCode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const cartItems = Object.values(cart);
  const bill = calculateBill(cartItems, products, darkStore, appliedCouponCode);
  const activeAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;
  const addressStore = activeAddress
    ? resolveDarkStoreByPin(activeAddress.pinCode, darkStores)
    : null;
  const hasZoneMismatch =
    Boolean(activeAddress && darkStore) && addressStore?.id !== darkStore?.id;

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !recipientName.trim() ||
      !/^\d{10}$/.test(phone.trim()) ||
      !line1.trim() ||
      !/^\d{6}$/.test(pinCode.trim())
    ) {
      setErrorMsg(
        'Enter recipient name, 10-digit phone number, address line, and 6-digit pin code.'
      );
      return;
    }
    setErrorMsg(null);
    addAddress({
      label,
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      landmark: landmark.trim(),
      pinCode: pinCode.trim(),
      isDefault: addresses.length === 0,
    });
    setRecipientName('');
    setPhone('');
    setLine1('');
    setLandmark('');
    setShowNewForm(false);
  };

  const handlePlaceOrder = () => {
    if (!selectedAddressId) {
      setErrorMsg('Please select or add a delivery address.');
      return;
    }
    setErrorMsg(null);
    const result = placeOrder(selectedAddressId);
    if (result.ok) {
      navigate(`/orders/${result.orderId}`);
    } else {
      setErrorMsg(result.reason);
    }
  };

  const handleAutoAdjustConflicts = () => {
    if (!checkoutConflicts) return;
    for (const c of checkoutConflicts) {
      updateCartQty(c.variantId, c.availableQty);
    }
    clearCheckoutConflicts();
    setErrorMsg(null);
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => setCheckoutOpen(false)}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 id="checkout-modal-title" className={styles.title}>
              Checkout &amp; Delivery Address
            </h2>
            <p className={styles.subtitle}>
              {darkStore
                ? `Fulfilling via ${darkStore.name} (${darkStore.etaMinutes} mins)`
                : 'Select a serviceable zone'}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => setCheckoutOpen(false)}
            aria-label="Close checkout"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.sectionHead}>
            <span className={styles.sectionTitle}>Saved Delivery Addresses</span>
            <button
              type="button"
              className={styles.addAddrBtn}
              onClick={() => {
                setShowNewForm((prev) => !prev);
                setPinCode(activePinCode);
              }}
            >
              <Plus size={14} />
              {showNewForm ? 'Cancel' : 'Add New'}
            </button>
          </div>

          {showNewForm && (
            <form onSubmit={handleSaveAddress} className={styles.addrForm}>
              <div className={styles.labelPills}>
                {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    className={`${styles.labelPill} ${
                      label === lbl ? styles.labelPillActive : ''
                    }`}
                    onClick={() => setLabel(lbl)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className={styles.formGrid}>
                <input
                  type="text"
                  placeholder="Recipient Full Name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="10-digit Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <input
                type="text"
                placeholder="Flat / House No., Building, Street"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
              />
              <div className={styles.formGrid}>
                <input
                  type="text"
                  placeholder="Landmark (optional)"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="6-digit Pin Code"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Save Address
              </button>
            </form>
          )}

          <div className={styles.addressList}>
            {addresses.map((addr) => {
              const selected = addr.id === selectedAddressId;
              const addrStore = resolveDarkStoreByPin(addr.pinCode, darkStores);
              return (
                <div
                  key={addr.id}
                  className={`${styles.addrCard} ${
                    selected ? styles.addrCardSelected : ''
                  }`}
                >
                  <button
                    type="button"
                    className={styles.addrSelectArea}
                    onClick={() => {
                      selectAddress(addr.id);
                      setErrorMsg(null);
                    }}
                  >
                    <div className={styles.addrTop}>
                      <span className={styles.addrBadge}>
                        <MapPin size={12} /> {addr.label}
                      </span>
                      <span className={styles.addrPin}>Pin {addr.pinCode}</span>
                      {!addrStore && (
                        <span className={styles.addrWarn}>Unserviceable</span>
                      )}
                      {selected && (
                        <CheckCircle2 size={16} className={styles.checkIcon} />
                      )}
                    </div>
                    <div className={styles.addrLine}>{addr.line1}</div>
                    <div className={styles.addrMeta}>
                      {addr.recipientName} · +91 {addr.phone}
                      {addr.landmark ? ` · ${addr.landmark}` : ''}
                    </div>
                  </button>
                  {addresses.length > 1 && (
                    <button
                      type="button"
                      className={styles.delBtn}
                      onClick={() => deleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label} address`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {hasZoneMismatch && activeAddress && (
            <div className={styles.mismatchBox} role="alert">
              <AlertCircle size={17} />
              <div className={styles.mismatchCopy}>
                <strong>Address pin ({activeAddress.pinCode})</strong> belongs to a
                different dark store than your active zone ({activePinCode}).
                {addressStore ? (
                  <button
                    type="button"
                    className={styles.switchZoneBtn}
                    onClick={() => requestPinCodeChange(activeAddress.pinCode, 'check')}
                  >
                    Switch Delivery Zone to {activeAddress.pinCode}
                  </button>
                ) : (
                  <span> Please choose a serviceable address.</span>
                )}
              </div>
            </div>
          )}

          {checkoutConflicts && checkoutConflicts.length > 0 && (
            <div className={styles.conflictBox} role="alert">
              <div className={styles.conflictHead}>
                <AlertCircle size={16} />
                <span>Atomic Stock Check Failed — No Stock Deducted</span>
              </div>
              <ul className={styles.conflictList}>
                {checkoutConflicts.map((c) => (
                  <li key={c.variantId}>
                    <strong>
                      {c.productName} ({c.variantLabel})
                    </strong>
                    : requested {c.requestedQty}, available {c.availableQty}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAutoAdjustConflicts}
              >
                Auto-Adjust Cart to Available Stock
              </button>
            </div>
          )}

          {errorMsg && <p className={styles.errorBanner}>{errorMsg}</p>}

          <div className={styles.summaryCard}>
            <div className={styles.summaryRow}>
              <span>Items ({cartItems.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="tabular-nums">{formatINR(bill.itemOfferTotal)}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Delivery &amp; Handling</span>
              <span className="tabular-nums">
                {formatINR(bill.deliveryFee + bill.handlingFee)}
              </span>
            </div>
            {bill.couponDiscount > 0 && (
              <div className={`${styles.summaryRow} ${styles.savingsRow}`}>
                <span>Coupon ({bill.couponCode})</span>
                <span className="tabular-nums">-{formatINR(bill.couponDiscount)}</span>
              </div>
            )}
            <div className={styles.summaryTotal}>
              <span>Payable Total</span>
              <span className="tabular-nums">{formatINR(bill.grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.atomicNote}>
            <ShieldCheck size={14} />
            <span>Atomic stock lock verified on order placement</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px 16px', fontSize: '15px' }}
            onClick={handlePlaceOrder}
            disabled={cartItems.length === 0 || !darkStore}
          >
            Place Order · {formatINR(bill.grandTotal)}
          </button>
        </div>
      </div>
    </div>
  );
}
