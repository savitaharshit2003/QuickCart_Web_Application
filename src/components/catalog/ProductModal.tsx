import { useEffect, useState } from 'react';
import { Minus, Plus, Store, X, Zap } from 'lucide-react';
import {
  calculateDiscountPercent,
  formatINR,
  resolveDarkStoreByPin,
} from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import { ProductThumb } from '../common/ProductThumb';
import styles from './ProductModal.module.css';

export function ProductModal() {
  const activeProductId = useAppStore((s) => s.activeProductId);
  const setActiveProductId = useAppStore((s) => s.setActiveProductId);
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const inventory = useAppStore((s) => s.inventory);
  const cart = useAppStore((s) => s.cart);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateCartQty = useAppStore((s) => s.updateCartQty);

  const product = products.find((p) => p.id === activeProductId) ?? null;
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
    }
  }, [product]);

  if (!product) return null;

  const category = categories.find((c) => c.id === product.categoryId);
  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const stock = darkStore && selectedVariant ? inventory[darkStore.id]?.[selectedVariant.id] ?? 0 : 0;
  const qtyInCart = selectedVariant ? cart[selectedVariant.id]?.quantity ?? 0 : 0;
  const discountPct = selectedVariant
    ? calculateDiscountPercent(selectedVariant.mrp, selectedVariant.offerPrice)
    : 0;

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={() => setActiveProductId(null)}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={() => setActiveProductId(null)}
          aria-label="Close product details"
        >
          <X size={18} />
        </button>

        <div className={styles.grid}>
          <div className={styles.artBox}>
            <ProductThumb
              emoji={product.emoji}
              imageUrl={product.imageUrl}
              imageBg={product.imageBg}
              alt={product.name}
              size="lg"
            />
          </div>

          <div className={styles.details}>
            <div className={styles.metaTop}>
              <span className={styles.categoryTag}>{category?.name ?? 'Grocery'}</span>
              {darkStore && (
                <span className={`${styles.etaTag} tabular-nums`}>
                  <Zap size={12} fill="currentColor" /> {darkStore.etaMinutes} mins
                </span>
              )}
            </div>

            <div className={styles.brand}>{product.brand}</div>
            <h2 id="product-modal-title" className={styles.title}>
              {product.name}
            </h2>
            <p className={styles.desc}>{product.description}</p>

            {darkStore && (
              <div className={styles.storeInfo}>
                <Store size={14} />
                <span>
                  Stock at <strong>{darkStore.name}</strong>:{' '}
                  <strong className="tabular-nums">
                    {stock > 0 ? `${stock} units available` : 'Out of stock'}
                  </strong>
                </span>
              </div>
            )}

            <div className={styles.variantsSection}>
              <div className={styles.variantsLabel}>Select Unit Pack</div>
              <div className={styles.variantCards}>
                {product.variants.map((v) => {
                  const vStock = darkStore ? inventory[darkStore.id]?.[v.id] ?? 0 : 0;
                  const vDiscount = calculateDiscountPercent(v.mrp, v.offerPrice);
                  const active = v.id === selectedVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`${styles.variantCard} ${
                        active ? styles.variantCardActive : ''
                      }`}
                    >
                      <div className={styles.variantCardTop}>
                        <span>{v.label}</span>
                        {vDiscount > 0 && (
                          <span className={styles.vDiscount}>{vDiscount}% OFF</span>
                        )}
                      </div>
                      <div className={`${styles.variantPrices} tabular-nums`}>
                        <strong>{formatINR(v.offerPrice)}</strong>
                        {v.mrp > v.offerPrice && (
                          <span className={styles.vMrp}>{formatINR(v.mrp)}</span>
                        )}
                      </div>
                      <div className={styles.vStock}>
                        {!darkStore
                          ? 'Unavailable'
                          : vStock <= 0
                          ? 'Out of stock'
                          : `${vStock} left`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedVariant && (
              <div className={styles.actionBar}>
                <div className={styles.selectedPrice}>
                  <span className={`${styles.mainPrice} tabular-nums`}>
                    {formatINR(selectedVariant.offerPrice)}
                  </span>
                  {selectedVariant.mrp > selectedVariant.offerPrice && (
                    <span className={`${styles.mainMrp} tabular-nums`}>
                      MRP {formatINR(selectedVariant.mrp)} ({discountPct}% off)
                    </span>
                  )}
                </div>

                {!darkStore || stock <= 0 ? (
                  <button type="button" className="btn btn-secondary" disabled>
                    {darkStore ? 'Out of Stock' : 'Unserviceable Zone'}
                  </button>
                ) : qtyInCart === 0 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => addToCart(product.id, selectedVariant.id)}
                  >
                    Add to Cart
                  </button>
                ) : (
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      className={styles.stepBtn}
                      onClick={() => updateCartQty(selectedVariant.id, qtyInCart - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="tabular-nums">{qtyInCart}</span>
                    <button
                      type="button"
                      className={styles.stepBtn}
                      onClick={() => updateCartQty(selectedVariant.id, qtyInCart + 1)}
                      disabled={qtyInCart >= stock}
                      aria-label="Increase quantity"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
