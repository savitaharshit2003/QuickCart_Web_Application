import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Filter, MapPin, Sparkles, Tag, Zap } from 'lucide-react';
import { ProductCard } from '../components/catalog/ProductCard';
import { CategoryBar } from '../components/layout/CategoryBar';
import {
  calculateDiscountPercent,
  formatINR,
  resolveDarkStoreByPin,
} from '../store/billing';
import { useAppStore } from '../store/useAppStore';
import styles from './HomePage.module.css';

type SortOption = 'recommended' | 'price-asc' | 'discount-desc';

export function HomePage() {
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const categories = useAppStore((s) => s.categories);
  const products = useAppStore((s) => s.products);
  const inventory = useAppStore((s) => s.inventory);
  const setPinModalOpen = useAppStore((s) => s.setPinModalOpen);
  const requestPinCodeChange = useAppStore((s) => s.requestPinCodeChange);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const activeCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;

  const handleSelectCategory = (catId: string | null) => {
    setSelectedCategoryId(catId);
    setSelectedSubId(null);
  };

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (selectedSubId && p.subcategoryId !== selectedSubId) return false;
      if (inStockOnly && darkStore) {
        const hasStock = p.variants.some(
          (v) => (inventory[darkStore.id]?.[v.id] ?? 0) > 0
        );
        if (!hasStock) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort(
        (a, b) => (a.variants[0]?.offerPrice ?? 0) - (b.variants[0]?.offerPrice ?? 0)
      );
    } else if (sortBy === 'discount-desc') {
      list = [...list].sort((a, b) => {
        const dA = calculateDiscountPercent(
          a.variants[0]?.mrp ?? 0,
          a.variants[0]?.offerPrice ?? 0
        );
        const dB = calculateDiscountPercent(
          b.variants[0]?.mrp ?? 0,
          b.variants[0]?.offerPrice ?? 0
        );
        return dB - dA;
      });
    }

    return list;
  }, [products, selectedCategoryId, selectedSubId, inStockOnly, sortBy, darkStore, inventory]);

  return (
    <main className={`container ${styles.page}`}>
      {!darkStore ? (
        <section className={styles.unserviceableBanner} role="alert">
          <div className={styles.unserviceableLeft}>
            <div className={styles.warnIcon}>
              <AlertTriangle size={22} />
            </div>
            <div>
              <h1 className={styles.unserviceableTitle}>
                Pin code {activePinCode} is currently outside our delivery zone
              </h1>
              <p className={styles.unserviceableSub}>
                Switch to an active dark store to view hyperlocal inventory and place
                10-minute orders.
              </p>
            </div>
          </div>
          <div className={styles.quickSwitchRow}>
            {darkStores.map((store) => (
              <button
                key={store.id}
                type="button"
                className="btn btn-primary"
                onClick={() => requestPinCodeChange(store.pinCodes[0], 'check')}
              >
                <MapPin size={15} />
                {store.pinCodes[0]} · {store.zoneLabel.split(',')[0]}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPinModalOpen(true)}
            >
              Enter Another Pin
            </button>
          </div>
        </section>
      ) : (
        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <Zap size={13} fill="currentColor" />
              <span>
                {darkStore.name} · {darkStore.etaMinutes} mins delivery
              </span>
            </div>
            <h1 className={styles.heroTitle}>
              Groceries &amp; daily essentials at your doorstep in{' '}
              <span className={styles.heroHighlight}>{darkStore.etaMinutes} minutes</span>
            </h1>
            <p className={styles.heroSub}>
              Live inventory for pin code <strong>{activePinCode}</strong>. Free delivery
              on orders above{' '}
              <strong className="tabular-nums">
                {formatINR(darkStore.freeDeliveryThreshold)}
              </strong>
              .
            </p>
          </div>

          <div className={styles.promoBox}>
            <div className={styles.promoTag}>
              <Tag size={14} />
              <span>LIMITED OFFER</span>
            </div>
            <div className={styles.promoHeadline}>Flat ₹50 OFF on ₹249+</div>
            <div className={styles.promoCodeRow}>
              <span>Use code</span>
              <code>FIRST50</code>
            </div>
            <div className={styles.promoAlt}>or QUICK10 for 10% off ₹149+</div>
          </div>
        </section>
      )}

      <CategoryBar
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={handleSelectCategory}
      />

      {activeCategory && (
        <div className={styles.subcatStrip}>
          <div className={styles.subcatPills}>
            <button
              type="button"
              className={`${styles.subPill} ${
                selectedSubId === null ? styles.subPillActive : ''
              }`}
              onClick={() => setSelectedSubId(null)}
            >
              All {activeCategory.name}
            </button>
            {activeCategory.subcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                className={`${styles.subPill} ${
                  selectedSubId === sub.id ? styles.subPillActive : ''
                }`}
                onClick={() =>
                  setSelectedSubId(selectedSubId === sub.id ? null : sub.id)
                }
              >
                {sub.name}
              </button>
            ))}
          </div>
          <Link to={`/category/${activeCategory.slug}`} className={styles.catDeepLink}>
            Open Category View <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <section className={styles.catalogHeader}>
        <div className={styles.catalogTitleWrap}>
          <h2 className={styles.catalogTitle}>
            <Sparkles size={18} className={styles.sparkleIcon} />
            {activeCategory ? activeCategory.name : 'All Hyperlocal Essentials'}
          </h2>
          <span className={`${styles.countPill} tabular-nums`}>
            {filteredProducts.length} items
          </span>
        </div>

        <div className={styles.controls}>
          <label className={styles.stockToggle}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            <span>In stock only</span>
          </label>

          <div className={styles.sortWrap}>
            <Filter size={14} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className={styles.sortSelect}
            >
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="discount-desc">Highest Discount</option>
            </select>
          </div>
        </div>
      </section>

      {filteredProducts.length === 0 ? (
        <div className={styles.emptyGrid}>
          <p>No products match the selected filters at this dark store.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSelectedCategoryId(null);
              setSelectedSubId(null);
              setInStockOnly(false);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className={styles.productGrid} aria-label="Product catalog">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </section>
      )}
    </main>
  );
}
