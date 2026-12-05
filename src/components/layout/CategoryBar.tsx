import { Link } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import styles from './CategoryBar.module.css';

interface CategoryBarProps {
  selectedCategoryId: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
  linkMode?: boolean;
}

export function CategoryBar({
  selectedCategoryId,
  onSelectCategory,
  linkMode = false,
}: CategoryBarProps) {
  const categories = useAppStore((s) => s.categories);

  return (
    <div className={styles.wrap} aria-label="Product categories">
      <div className={styles.strip}>
        {onSelectCategory && (
          <button
            type="button"
            className={`${styles.tile} ${
              selectedCategoryId === null ? styles.tileActive : ''
            }`}
            onClick={() => onSelectCategory(null)}
          >
            <span className={styles.iconBox} style={{ background: '#EEF2F7' }}>
              ✨
            </span>
            <span className={styles.label}>All Items</span>
          </button>
        )}

        {categories.map((cat) => {
          const isActive = selectedCategoryId === cat.id;
          if (linkMode) {
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`${styles.tile} ${isActive ? styles.tileActive : ''}`}
              >
                <span
                  className={styles.iconBox}
                  style={{ background: cat.accentBg }}
                >
                  {cat.icon}
                </span>
                <span className={styles.label}>{cat.name}</span>
              </Link>
            );
          }
          return (
            <button
              key={cat.id}
              type="button"
              className={`${styles.tile} ${isActive ? styles.tileActive : ''}`}
              onClick={() => onSelectCategory?.(isActive ? null : cat.id)}
            >
              <span className={styles.iconBox} style={{ background: cat.accentBg }}>
                {cat.icon}
              </span>
              <span className={styles.label}>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
