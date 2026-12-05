import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Clock,
  MapPin,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  X,
  Zap,
} from 'lucide-react';
import { calculateBill, formatINR, resolveDarkStoreByPin } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import { ProductThumb } from '../common/ProductThumb';
import styles from './Header.module.css';

export function Header() {
  const location = useLocation();
  const activePinCode = useAppStore((s) => s.activePinCode);
  const darkStores = useAppStore((s) => s.darkStores);
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const inventory = useAppStore((s) => s.inventory);
  const cart = useAppStore((s) => s.cart);
  const appliedCouponCode = useAppStore((s) => s.appliedCouponCode);
  const orders = useAppStore((s) => s.orders);
  const recentSearches = useAppStore((s) => s.recentSearches);

  const setPinModalOpen = useAppStore((s) => s.setPinModalOpen);
  const setCartOpen = useAppStore((s) => s.setCartOpen);
  const setActiveProductId = useAppStore((s) => s.setActiveProductId);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateCartQty = useAppStore((s) => s.updateCartQty);
  const addRecentSearch = useAppStore((s) => s.addRecentSearch);

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const darkStore = resolveDarkStoreByPin(activePinCode, darkStores);
  const cartItems = Object.values(cart);
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const bill = calculateBill(cartItems, products, darkStore, appliedCouponCode);
  const activeOrdersCount = orders.filter((o) => o.status !== 'Delivered').length;

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const catName =
          categories.find((c) => c.id === p.categoryId)?.name.toLowerCase() ?? '';
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          catName.includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 8);
  }, [query, products, categories]);

  const showDropdown = searchFocused && (query.trim().length > 0 || recentSearches.length > 0);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.leftGroup}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandMark}>
              <Zap size={18} fill="currentColor" />
            </span>
            <span className={styles.brandText}>
              Quick<span className={styles.brandAccent}>Dash</span>
            </span>
          </Link>

          <button
            type="button"
            className={`${styles.locationBtn} ${
              !darkStore ? styles.locationUnserviceable : ''
            }`}
            onClick={() => setPinModalOpen(true)}
            aria-label="Change delivery pin code"
          >
            <MapPin size={16} className={styles.locationPin} />
            <div className={styles.locationCopy}>
              <span className={`${styles.etaLine} tabular-nums`}>
                {darkStore
                  ? `Delivery in ${darkStore.etaMinutes} mins`
                  : 'Zone Unserviceable'}
              </span>
              <span className={styles.zoneLine}>
                {darkStore
                  ? `${darkStore.zoneLabel} · ${activePinCode}`
                  : `Pin ${activePinCode} · Change`}
                <ChevronDown size={13} />
              </span>
            </div>
          </button>
        </div>

        <div className={styles.searchWrap} ref={searchWrapRef}>
          <div className={styles.searchBox}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  addRecentSearch(query);
                }
              }}
              placeholder='Search "milk", "tomato", "maggi", "chips"...'
              className={styles.searchInput}
              aria-label="Instant product search"
            />
            {query && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {showDropdown && (
            <div className={styles.dropdown} role="listbox" aria-label="Search results">
              {query.trim().length === 0 ? (
                <div className={styles.recentBlock}>
                  <div className={styles.dropdownLabel}>
                    <Clock size={13} />
                    <span>Recent Searches</span>
                  </div>
                  <div className={styles.recentChips}>
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className={styles.recentChip}
                        onClick={() => setQuery(term)}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className={styles.emptySearch}>
                  No products found for “{query}”. Try searching for milk, eggs, or snacks.
                </div>
              ) : (
                <div className={styles.resultList}>
                  {searchResults.map((product) => {
                    const variant = product.variants[0];
                    if (!variant) return null;
                    const stock = darkStore
                      ? inventory[darkStore.id]?.[variant.id] ?? 0
                      : 0;
                    const qty = cart[variant.id]?.quantity ?? 0;

                    return (
                      <div key={product.id} className={styles.resultRow}>
                        <button
                          type="button"
                          className={styles.resultMain}
                          onClick={() => {
                            addRecentSearch(product.name);
                            setActiveProductId(product.id);
                            setSearchFocused(false);
                          }}
                        >
                          <div className={styles.resultThumb}>
                            <ProductThumb
                              emoji={product.emoji}
                              imageUrl={product.imageUrl}
                              imageBg={product.imageBg}
                              alt={product.name}
                              size="sm"
                            />
                          </div>
                          <div className={styles.resultInfo}>
                            <div className={styles.resultName}>{product.name}</div>
                            <div className={`${styles.resultMeta} tabular-nums`}>
                              <span>{variant.label}</span>
                              <span>·</span>
                              <strong>{formatINR(variant.offerPrice)}</strong>
                              {variant.mrp > variant.offerPrice && (
                                <span className={styles.resultMrp}>
                                  {formatINR(variant.mrp)}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        {!darkStore || stock <= 0 ? (
                          <span className={styles.resultOos}>
                            {darkStore ? 'Out of Stock' : 'Unavailable'}
                          </span>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            className={styles.resultAddBtn}
                            onClick={() => {
                              addRecentSearch(query);
                              addToCart(product.id, variant.id);
                            }}
                          >
                            ADD
                          </button>
                        ) : (
                          <div className={styles.resultStepper}>
                            <button
                              type="button"
                              onClick={() => updateCartQty(variant.id, qty - 1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(variant.id, qty + 1)}
                              disabled={qty >= stock}
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <nav className={styles.navActions} aria-label="Primary navigation">
          <Link
            to="/orders"
            className={`${styles.navLink} ${
              location.pathname.startsWith('/orders') ? styles.navLinkActive : ''
            }`}
          >
            <Package size={16} />
            <span className={styles.navText}>Orders</span>
            {activeOrdersCount > 0 && (
              <span className={`${styles.liveBadge} tabular-nums`}>
                {activeOrdersCount}
              </span>
            )}
          </Link>

          <Link
            to="/admin"
            className={`${styles.navLink} ${
              location.pathname.startsWith('/admin') ? styles.navLinkActive : ''
            }`}
          >
            <ShieldCheck size={16} />
            <span className={styles.navText}>Admin</span>
          </Link>

          <button
            type="button"
            className={styles.cartBtn}
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart with ${totalCartCount} items`}
          >
            <ShoppingCart size={17} />
            {totalCartCount > 0 ? (
              <div className={`${styles.cartMeta} tabular-nums`}>
                <span className={styles.cartCount}>
                  {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'}
                </span>
                <span className={styles.cartTotal}>{formatINR(bill.grandTotal)}</span>
              </div>
            ) : (
              <span className={styles.cartEmptyText}>My Cart</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
