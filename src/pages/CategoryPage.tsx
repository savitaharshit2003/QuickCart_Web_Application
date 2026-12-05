import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ProductCard } from '../components/catalog/ProductCard';
import { CategoryBar } from '../components/layout/CategoryBar';
import { useAppStore } from '../store/useAppStore';
import styles from './CategoryPage.module.css';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const categories = useAppStore((s) => s.categories);
  const products = useAppStore((s) => s.products);

  const category = categories.find((c) => c.slug === slug) ?? categories[0];
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);

  const items = useMemo(() => {
    if (!category) return [];
    return products.filter(
      (p) =>
        p.categoryId === category.id &&
        (!selectedSubId || p.subcategoryId === selectedSubId)
    );
  }, [category, products, selectedSubId]);

  if (!category) return null;

  return (
    <main className={`container ${styles.page}`}>
      <div className={styles.breadcrumb}>
        <Link to="/" className={styles.backLink}>
          <ArrowLeft size={15} /> Back to Storefront
        </Link>
      </div>

      <CategoryBar selectedCategoryId={category.id} linkMode />

      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Subcategories">
          <div className={styles.sideTitle}>
            <span>{category.icon}</span>
            <span>{category.name}</span>
          </div>
          <button
            type="button"
            className={`${styles.sideBtn} ${
              selectedSubId === null ? styles.sideBtnActive : ''
            }`}
            onClick={() => setSelectedSubId(null)}
          >
            All Items
          </button>
          {category.subcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              className={`${styles.sideBtn} ${
                selectedSubId === sub.id ? styles.sideBtnActive : ''
              }`}
              onClick={() => setSelectedSubId(sub.id)}
            >
              {sub.name}
            </button>
          ))}
        </aside>

        <section className={styles.mainArea}>
          <div className={styles.topRow}>
            <h1 className={styles.heading}>
              {selectedSubId
                ? category.subcategories.find((s) => s.id === selectedSubId)?.name
                : category.name}
            </h1>
            <span className={`${styles.count} tabular-nums`}>
              {items.length} products
            </span>
          </div>

          <div className={styles.grid}>
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
