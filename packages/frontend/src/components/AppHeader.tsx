import { Link, useLocation } from 'react-router-dom';

export function AppHeader({
  theme,
  onToggleTheme,
  liveLabel,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  liveLabel: string;
}) {
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const onCse = pathname.startsWith('/cse100');

  return (
    <header className="masthead">
      <Link to="/" className="no-underline" style={{ color: 'var(--ink)' }}>
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          aria-hidden="true"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          <path d="M2 10 16 3 30 10 16 17Z" fill="var(--accent)" />
          <path d="m2 16 14 7 14-7M2 22l14 7 14-7" />
        </svg>
        Learning Lab
      </Link>
      <div className="masthead-actions">
        <nav className="masthead-nav" aria-label="Primary">
          <Link to="/" aria-current={onHome ? 'page' : undefined}>
            Library
          </Link>
          <Link to="/cse100/search" aria-current={onCse ? 'page' : undefined}>
            CSE 100
          </Link>
        </nav>
        <span className="muted text-sm hidden sm:inline">{liveLabel}</span>
        <button className="btn" onClick={onToggleTheme}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </header>
  );
}
