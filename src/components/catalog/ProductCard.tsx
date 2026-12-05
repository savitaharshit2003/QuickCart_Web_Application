import { useEffect, useState } from 'react';
import { Minus, Plus, Zap } from 'lucide-react';
import {
  calculateDiscountPercent,
  formatINR,
  resolveDarkStoreByPin,
} from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import type { Product } from '../../types/domain';
import { ProductThumb } from '../common/ProductThumb';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const inventory = useAppStore((s) => s.inventory);
  const cart = useAppStore((s) => s.cart);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateCartQty = useAppStore((s) => s.updateCartQty);
  const setActiveProductId = useAppStore((s) => s.setActiveProductId);

  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ''
  );

  useEffect(() => {
    if (!product.variants.some((v) => v.id === selectedVariantId)) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
    }
  }, [product.variants, selectedVariantId]);

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  if (!variant) return null;

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const stock = darkStore ? inventory[darkStore.id]?.[variant.id] ?? 0 : 0;
  const qtyInCart = cart[variant.id]?.quantity ?? 0;
  const discountPct = calculateDiscountPercent(variant.mrp, variant.offerPrice);
  const isOutOfStock = Boolean(darkStore) && stock <= 0;
  const isLowStock = Boolean(darkStore) && stock > 0 && stock <= 3;

  return (
    <article className={styles.card}>
      <button
        type="button"
        className={styles.thumbBtn}
        onClick={() => setActiveProductId(product.id)}
        aria-label={`View details for ${product.name}`}
      >
        <ProductThumb
          emoji={product.emoji}
          imageUrl={product.imageUrl}
          imageBg={product.imageBg}
          alt={product.name}
          size="md"
        />
        {discountPct > 0 && (
          <span className={`${styles.discountBadge} tabular-nums`}>
            {discountPct}% OFF
          </span>
        )}
        {isLowStock && (
          <span className={`${styles.lowStockBadge} tabular-nums`}>
            Only {stock} left
          </span>
        )}
        {!isLowStock && product.badge && (
          <span className={styles.featureBadge}>{product.badge}</span>
        )}
      </button>

      <div className={styles.body}>
        <div className={styles.etaRow}>
          <span className={`${styles.etaPill} tabular-nums`}>
            <Zap size={10} fill="currentColor" />
            {darkStore ? `${darkStore.etaMinutes} MINS` : 'UNAVAILABLE'}
          </span>
          <span className={styles.brandText}>{product.brand}</span>
        </div>

        <button
          type="button"
          className={styles.titleBtn}
          onClick={() => setActiveProductId(product.id)}
        >
          <h3 className={styles.title}>{product.name}</h3>
        </button>

        <div className={styles.variantRow}>
          {product.variants.length > 1 ? (
            <div className={styles.variantPills} role="group" aria-label="Unit variants">
              {product.variants.map((v) => {
                const vStock = darkStore ? inventory[darkStore.id]?.[v.id] ?? 0 : 0;
                const active = v.id === variant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`${styles.variantPill} ${
                      active ? styles.variantPillActive : ''
                    } ${darkStore && vStock <= 0 ? styles.variantOos : ''}`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className={styles.singleVariant}>{variant.label}</span>
          )}
        </div>

        <div className={styles.footer}>
          <div className={styles.priceBox}>
            <span className={`${styles.offerPrice} tabular-nums`}>
              {formatINR(variant.offerPrice)}
            </span>
            {variant.mrp > variant.offerPrice && (
              <span className={`${styles.mrpPrice} tabular-nums`}>
                {formatINR(variant.mrp)}
              </span>
            )}
          </div>

          {!darkStore ? (
            <span className={styles.oosTag}>No Zone</span>
          ) : isOutOfStock ? (
            <span className={styles.oosTag}>Out of Stock</span>
          ) : qtyInCart === 0 ? (
            <button
              type="button"
              className={styles.addBtn}
              onClick={() => addToCart(product.id, variant.id)}
              aria-label={`Add ${product.name} (${variant.label}) to cart`}
            >
              ADD
            </button>
          ) : (
            <div className={styles.stepper} role="group" aria-label="Quantity selector">
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => updateCartQty(variant.id, qtyInCart - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus size={13} strokeWidth={2.8} />
              </button>
              <span className={`${styles.stepCount} tabular-nums`}>{qtyInCart}</span>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => updateCartQty(variant.id, qtyInCart + 1)}
                disabled={qtyInCart >= stock}
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus size={13} strokeWidth={2.8} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
