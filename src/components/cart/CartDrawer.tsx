import { useState } from 'react';
import {
  ArrowRight,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { SEED_COUPONS } from '../../data/seed';
import { calculateBill, formatINR, resolveDarkStoreByPin } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import { ProductThumb } from '../common/ProductThumb';
import styles from './CartDrawer.module.css';

export function CartDrawer() {
  const isCartOpen = useAppStore((s) => s.isCartOpen);
  const setCartOpen = useAppStore((s) => s.setCartOpen);
  const setCheckoutOpen = useAppStore((s) => s.setCheckoutOpen);
  const setPinModalOpen = useAppStore((s) => s.setPinModalOpen);

  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const products = useAppStore((s) => s.products);
  const inventory = useAppStore((s) => s.inventory);
  const cart = useAppStore((s) => s.cart);
  const appliedCouponCode = useAppStore((s) => s.appliedCouponCode);

  const updateCartQty = useAppStore((s) => s.updateCartQty);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const clearCart = useAppStore((s) => s.clearCart);
  const applyCoupon = useAppStore((s) => s.applyCoupon);
  const removeCoupon = useAppStore((s) => s.removeCoupon);

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!isCartOpen) return null;

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const cartItems = Object.values(cart);
  const totalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const bill = calculateBill(cartItems, products, darkStore, appliedCouponCode);
  const freeProgress = Math.min(
    100,
    Math.round((bill.itemOfferTotal / bill.freeDeliveryThreshold) * 100)
  );

  const handleCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={() => setCartOpen(false)}
    >
      <aside className={styles.drawer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 id="cart-drawer-title" className={styles.title}>
              My Cart
              {totalCount > 0 && (
                <span className={`${styles.countBadge} tabular-nums`}>
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
              )}
            </h2>
            <p className={styles.subtitle}>
              {darkStore
                ? `Delivering in ${darkStore.etaMinutes} mins from ${darkStore.name}`
                : `Pin ${activePinCode} is unserviceable`}
            </p>
          </div>
          <div className={styles.headerActions}>
            {cartItems.length > 0 && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={clearCart}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setCartOpen(false)}
              aria-label="Close cart drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>
              <ShoppingBag size={36} />
            </div>
            <h3>Your cart is empty</h3>
            <p>Add fresh groceries, snacks, or daily essentials to get started.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCartOpen(false)}
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <>
            <div className={styles.scrollBody}>
              {darkStore && (
                <div className={styles.deliveryMeter}>
                  <div className={styles.meterTop}>
                    <Truck size={15} />
                    {bill.amountForFreeDelivery === 0 ? (
                      <span>
                        Yay! You unlocked <strong>FREE Delivery</strong>
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        Add <strong>{formatINR(bill.amountForFreeDelivery)}</strong> more
                        for FREE delivery
                      </span>
                    )}
                  </div>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${freeProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className={styles.itemsCard}>
                {cartItems.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  const variant = product?.variants.find((v) => v.id === item.variantId);
                  if (!product || !variant) return null;
                  const stock = darkStore
                    ? inventory[darkStore.id]?.[variant.id] ?? 0
                    : 0;

                  return (
                    <div key={item.variantId} className={styles.itemRow}>
                      <div className={styles.itemThumb}>
                        <ProductThumb
                          emoji={product.emoji}
                          imageUrl={product.imageUrl}
                          imageBg={product.imageBg}
                          alt={product.name}
                          size="sm"
                        />
                      </div>

                      <div className={styles.itemInfo}>
                        <div className={styles.itemName}>{product.name}</div>
                        <div className={styles.itemVariant}>
                          {variant.label} · {formatINR(variant.offerPrice)}/unit
                        </div>
                        {darkStore && stock < item.quantity && (
                          <div className={styles.stockWarning}>
                            Only {stock} left in stock
                          </div>
                        )}
                      </div>

                      <div className={styles.itemRight}>
                        <div className={styles.stepper}>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(variant.id, item.quantity - 1)
                            }
                            aria-label={`Decrease ${product.name}`}
                          >
                            <Minus size={12} />
                          </button>
                          <span className="tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(variant.id, item.quantity + 1)
                            }
                            disabled={item.quantity >= stock}
                            aria-label={`Increase ${product.name}`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <div className={styles.linePrices}>
                          <span className={`${styles.lineOffer} tabular-nums`}>
                            {formatINR(variant.offerPrice * item.quantity)}
                          </span>
                          {variant.mrp > variant.offerPrice && (
                            <span className={`${styles.lineMrp} tabular-nums`}>
                              {formatINR(variant.mrp * item.quantity)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          className={styles.trashBtn}
                          onClick={() => removeFromCart(variant.id)}
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.couponCard}>
                <div className={styles.cardHeading}>
                  <Tag size={14} />
                  <span>Coupons &amp; Offers</span>
                </div>
                {bill.couponCode ? (
                  <div className={styles.appliedCoupon}>
                    <div>
                      <strong>{bill.couponCode}</strong> applied · Saved{' '}
                      <strong className="tabular-nums">
                        {formatINR(bill.couponDiscount)}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className={styles.removeCouponBtn}
                      onClick={() => {
                        removeCoupon();
                        setCouponFeedback(null);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleCouponSubmit} className={styles.couponForm}>
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter code (e.g. FIRST50)"
                        className={styles.couponInput}
                        aria-label="Coupon code"
                      />
                      <button type="submit" className="btn btn-secondary">
                        Apply
                      </button>
                    </form>
                    <div className={styles.couponChips}>
                      {SEED_COUPONS.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          className={styles.couponChip}
                          onClick={() => {
                            const res = applyCoupon(c.code);
                            setCouponFeedback(res);
                          }}
                        >
                          <code>{c.code}</code> — {c.description}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {couponFeedback && !couponFeedback.ok && (
                  <p className={styles.couponErr}>{couponFeedback.message}</p>
                )}
              </div>

              <div className={styles.billCard}>
                <div className={styles.cardHeading}>
                  <Receipt size={14} />
                  <span>Bill Details</span>
                </div>
                <div className={styles.billRow}>
                  <span>Items Total</span>
                  <span className="tabular-nums">
                    {bill.itemMrpTotal > bill.itemOfferTotal && (
                      <s className={styles.billMrp}>
                        {formatINR(bill.itemMrpTotal)}
                      </s>
                    )}{' '}
                    {formatINR(bill.itemOfferTotal)}
                  </span>
                </div>
                <div className={styles.billRow}>
                  <span>Delivery Charge</span>
                  <span className="tabular-nums">
                    {bill.deliveryFee === 0 ? (
                      <strong className={styles.freeText}>FREE</strong>
                    ) : (
                      formatINR(bill.deliveryFee)
                    )}
                  </span>
                </div>
                <div className={styles.billRow}>
                  <span>Handling Charge</span>
                  <span className="tabular-nums">{formatINR(bill.handlingFee)}</span>
                </div>
                {bill.couponDiscount > 0 && (
                  <div className={`${styles.billRow} ${styles.discountRow}`}>
                    <span>Coupon ({bill.couponCode})</span>
                    <span className="tabular-nums">
                      -{formatINR(bill.couponDiscount)}
                    </span>
                  </div>
                )}
                <div className={styles.billTotalRow}>
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatINR(bill.grandTotal)}</span>
                </div>

                {bill.totalSavings > 0 && (
                  <div className={`${styles.savingsBanner} tabular-nums`}>
                    <Sparkles size={14} />
                    <span>
                      Your total savings on this order:{' '}
                      <strong>{formatINR(bill.totalSavings)}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.footer}>
              {darkStore ? (
                <button
                  type="button"
                  className={styles.checkoutBtn}
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutOpen(true);
                  }}
                >
                  <div className={`${styles.checkoutTotal} tabular-nums`}>
                    <span>{formatINR(bill.grandTotal)}</span>
                    <small>TOTAL</small>
                  </div>
                  <span className={styles.checkoutCta}>
                    Proceed to Checkout <ArrowRight size={17} />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => setPinModalOpen(true)}
                >
                  Select a Serviceable Pin Code to Checkout
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
