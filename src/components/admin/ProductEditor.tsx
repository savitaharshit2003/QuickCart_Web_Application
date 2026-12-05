import { useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { formatINR } from '../../store/billing';
import { useAppStore } from '../../store/useAppStore';
import type { Product, ProductVariant } from '../../types/domain';
import { ProductThumb } from '../common/ProductThumb';
import styles from './AdminTabs.module.css';

function createBlankProduct(firstCategoryId: string, firstSubId: string): Product {
  const uid = Date.now().toString(36);
  return {
    id: `prod-${uid}`,
    name: '',
    brand: '',
    categoryId: firstCategoryId,
    subcategoryId: firstSubId,
    description: '',
    emoji: '🛍️',
    imageBg: '#E8F6EA',
    imageUrl: '',
    tags: [],
    variants: [
      {
        id: `sku-${uid}-1`,
        label: '500 g',
        mrp: 100,
        offerPrice: 85,
      },
    ],
  };
}

export function ProductEditor() {
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const upsertProduct = useAppStore((s) => s.upsertProduct);
  const deleteProduct = useAppStore((s) => s.deleteProduct);

  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.variants.some((v) => v.id.toLowerCase().includes(q))
    );
  });

  const handleOpenNew = () => {
    const cat = categories[0];
    setEditing(createBlankProduct(cat?.id ?? '', cat?.subcategories[0]?.id ?? ''));
    setFormErr(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || !editing.brand.trim()) {
      setFormErr('Product name and brand are required.');
      return;
    }
    if (editing.variants.length === 0) {
      setFormErr('Add at least one unit variant.');
      return;
    }
    for (const v of editing.variants) {
      if (!v.label.trim() || v.mrp <= 0 || v.offerPrice <= 0 || v.offerPrice > v.mrp) {
        setFormErr('Each variant needs a label and valid Offer Price <= MRP.');
        return;
      }
    }
    upsertProduct({
      ...editing,
      name: editing.name.trim(),
      brand: editing.brand.trim(),
      imageUrl: editing.imageUrl?.trim() || undefined,
      tags: editing.name.toLowerCase().split(/\s+/),
    });
    setEditing(null);
    setFormErr(null);
  };

  const updateVariantRow = (idx: number, patch: Partial<ProductVariant>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      variants: editing.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    });
  };

  const selectedCategory =
    categories.find((c) => c.id === editing?.categoryId) ?? categories[0];

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={15} />
          <input
            type="search"
            placeholder="Filter products by name, brand, or SKU..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenNew}>
          <Plus size={16} /> Create Product
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className={styles.editorCard}>
          <div className={styles.editorHead}>
            <h3>
              {products.some((p) => p.id === editing.id)
                ? `Edit: ${editing.name}`
                : 'Create New Product'}
            </h3>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setEditing(null)}
              aria-label="Close product editor"
            >
              <X size={16} />
            </button>
          </div>

          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>Product Name</span>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g. Organic Alphonso Mango"
              />
            </label>
            <label className={styles.field}>
              <span>Brand</span>
              <input
                type="text"
                value={editing.brand}
                onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                placeholder="e.g. OrchardPick"
              />
            </label>
            <label className={styles.field}>
              <span>Category</span>
              <select
                value={editing.categoryId}
                onChange={(e) => {
                  const cat = categories.find((c) => c.id === e.target.value);
                  setEditing({
                    ...editing,
                    categoryId: e.target.value,
                    subcategoryId: cat?.subcategories[0]?.id ?? '',
                  });
                }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span>Subcategory</span>
              <select
                value={editing.subcategoryId}
                onChange={(e) =>
                  setEditing({ ...editing, subcategoryId: e.target.value })
                }
              >
                {(selectedCategory?.subcategories ?? []).map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span>Emoji Icon</span>
              <input
                type="text"
                maxLength={4}
                value={editing.emoji}
                onChange={(e) => setEditing({ ...editing, emoji: e.target.value })}
              />
            </label>
            <label className={styles.field}>
              <span>Optional Image URL</span>
              <input
                type="url"
                value={editing.imageUrl ?? ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="https://..."
              />
            </label>
          </div>

          <label className={styles.field}>
            <span>Description</span>
            <input
              type="text"
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Short hyperlocal product description"
            />
          </label>

          <div className={styles.variantsBox}>
            <div className={styles.variantsHead}>
              <strong>Unit Variants &amp; Pricing</strong>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setEditing({
                    ...editing,
                    variants: [
                      ...editing.variants,
                      {
                        id: `sku-${Date.now().toString(36)}`,
                        label: '1 kg',
                        mrp: 180,
                        offerPrice: 150,
                      },
                    ],
                  })
                }
              >
                <Plus size={14} /> Add Variant
              </button>
            </div>

            {editing.variants.map((v, idx) => (
              <div key={v.id} className={styles.variantRow}>
                <input
                  type="text"
                  value={v.label}
                  onChange={(e) => updateVariantRow(idx, { label: e.target.value })}
                  placeholder="Unit (e.g. 500 g)"
                  aria-label="Variant unit label"
                />
                <input
                  type="number"
                  min={1}
                  value={v.mrp}
                  onChange={(e) =>
                    updateVariantRow(idx, { mrp: Number(e.target.value) })
                  }
                  placeholder="MRP"
                  aria-label="Variant MRP"
                />
                <input
                  type="number"
                  min={1}
                  value={v.offerPrice}
                  onChange={(e) =>
                    updateVariantRow(idx, { offerPrice: Number(e.target.value) })
                  }
                  placeholder="Offer Price"
                  aria-label="Variant Offer Price"
                />
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() =>
                    setEditing({
                      ...editing,
                      variants: editing.variants.filter((_, i) => i !== idx),
                    })
                  }
                  disabled={editing.variants.length <= 1}
                  aria-label="Remove variant"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          {formErr && <p className={styles.errText}>{formErr}</p>}

          <div className={styles.editorActions}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditing(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Product
            </button>
          </div>
        </form>
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Variants (MRP / Offer)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              return (
                <tr key={p.id}>
                  <td>
                    <div className={styles.prodCell}>
                      <div className={styles.miniThumb}>
                        <ProductThumb
                          emoji={p.emoji}
                          imageUrl={p.imageUrl}
                          imageBg={p.imageBg}
                          alt={p.name}
                          size="sm"
                        />
                      </div>
                      <div>
                        <div className={styles.prodName}>{p.name}</div>
                        <div className={styles.prodBrand}>{p.brand}</div>
                      </div>
                    </div>
                  </td>
                  <td>{cat?.name ?? '-'}</td>
                  <td>
                    <div className={styles.variantPills}>
                      {p.variants.map((v) => (
                        <span key={v.id} className={`${styles.vBadge} tabular-nums`}>
                          {v.label}: {formatINR(v.offerPrice)} (MRP {formatINR(v.mrp)})
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => {
                          setEditing(JSON.parse(JSON.stringify(p)));
                          setFormErr(null);
                        }}
                        aria-label={`Edit ${p.name}`}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className={`${styles.actionBtn} ${styles.dangerBtn}`}
                        onClick={() => deleteProduct(p.id)}
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
