import { useState, type ReactNode } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { ADMIN_DEMO_PASSCODE } from '../../data/seed';
import styles from './AdminGuard.module.css';

const ADMIN_SESSION_KEY = 'quickdash-admin-auth';

interface AdminGuardProps {
  children: (onLock: () => void) => ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const [authenticated, setAuthenticated] = useState<boolean>(
    () => sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true'
  );
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === ADMIN_DEMO_PASSCODE) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      setAuthenticated(true);
      setError(null);
      setPasscode('');
    } else {
      setError('Invalid passcode. Use demo code 1234.');
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setAuthenticated(false);
  };

  if (authenticated) {
    return <>{children(handleLock)}</>;
  }

  return (
    <main className={`container ${styles.gateWrap}`}>
      <div className={styles.card}>
        <div className={styles.iconBox}>
          <Lock size={24} />
        </div>
        <h1 className={styles.title}>Admin Console Protected</h1>
        <p className={styles.subtitle}>
          Client-side route guard for catalog management, dark-store stock updates,
          and order status progression.
        </p>

        <form onSubmit={handleLogin} className={styles.form}>
          <label htmlFor="admin-passcode" className={styles.label}>
            Enter Admin Passcode
          </label>
          <input
            id="admin-passcode"
            type="password"
            inputMode="numeric"
            value={passcode}
            onChange={(e) => {
              setPasscode(e.target.value);
              setError(null);
            }}
            placeholder="Passcode (demo: 1234)"
            className={styles.input}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            <ShieldCheck size={16} /> Unlock Admin Console
          </button>
        </form>

        <div className={styles.hint}>
          Demo passcode: <code>{ADMIN_DEMO_PASSCODE}</code> (frontend session guard)
        </div>
      </div>
    </main>
  );
}
