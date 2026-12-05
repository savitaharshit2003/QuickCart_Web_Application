import { useState } from 'react';
import { Plus, Search, Store } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import styles from './AdminTabs.module.css';

export function InventoryManager() {
  const darkStores = useAppStore((s) => s.darkStores);
  const products = useAppStore((s) => s.products);
  const inventory = useAppStore((s) => s.inventory);
  const updateStock = useAppStore((s) => s.updateStock);
  const pushToast = useAppStore((s) => s.pushToast);

  const [selectedStoreId, setSelectedStoreId] = useState(darkStores[0]?.id ?? '');
  const [search, setSearch] = useState('');

  const store = darkStores.find((s) => s.id === selectedStoreId) ?? darkStores[0];
  const storeInv = store ? inventory[store.id] ?? {} : {};

  const rows = products.flatMap((p) =>
    p.variants
      .filter((v) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          v.label.toLowerCase().includes(q) ||
          v.id.toLowerCase().includes(q)
        );
      })
      .map((v) => ({
        product: p,
        variant: v,
        stock: storeInv[v.id] ?? 0,
      }))
  );

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.storePicker}>
          <Store size={16} />
          <label htmlFor="admin-store-select" className="sr-only">
            Select Dark Store
          </label>
          <select
            id="admin-store-select"
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className={styles.storeSelect}
          >
            {darkStores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.pinCodes.join(', ')})
              </option>
            ))}
          </select>
        </div>

        <div className={styles.searchBox}>
          <Search size={15} />
          <input
            type="search"
            placeholder="Filter SKU, product, or variant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Product &amp; Variant</th>
              <th>SKU ID</th>
              <th>Current Stock</th>
              <th>Quick Adjust</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product, variant, stock }) => (
              <tr key={variant.id}>
                <td>
                  <div className={styles.prodName}>
                    {product.emoji} {product.name}
                  </div>
                  <div className={styles.prodBrand}>
                    {product.brand} · {variant.label}
                  </div>
                </td>
                <td>
                  <code className={styles.skuCode}>{variant.id}</code>
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) =>
                      store &&
                      updateStock(store.id, variant.id, Number(e.target.value))
                    }
                    aria-label={`Stock for ${product.name} ${variant.label}`}
                    className={`${styles.stockInput} tabular-nums ${
                      stock === 0 ? styles.stockZero : stock <= 3 ? styles.stockLow : ''
                    }`}
                  />
                </td>
                <td>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => {
                        if (!store) return;
                        updateStock(store.id, variant.id, stock + 10);
                        pushToast(
                          `Restocked ${product.name} (${variant.label}) +10`,
                          'success'
                        );
                      }}
                    >
                      <Plus size={13} /> +10
                    </button>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.dangerBtn}`}
                      onClick={() => {
                        if (!store) return;
                        updateStock(store.id, variant.id, 0);
                        pushToast(
                          `Marked ${product.name} (${variant.label}) Out of Stock`,
                          'warning'
                        );
                      }}
                    >
                      Set OOS
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
