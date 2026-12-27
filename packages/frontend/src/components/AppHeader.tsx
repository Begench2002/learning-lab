import { Link, NavLink, useMatch } from 'react-router-dom';

export function AppHeader({
  theme,
  onToggleTheme,
  liveLabel,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  liveLabel: string;
}) {
  const course = useMatch('/cse100/*');
  const themeAction = theme === 'dark' ? 'Light mode' : 'Dark mode';
  return (
    <header className="masthead">
      <Link to="/" className="brand">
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
      <nav aria-label="Main">
        <NavLink to="/" end>
          Library
        </NavLink>
        <Link to="/cse100/search" aria-current={course ? 'location' : undefined}>
          CSE 100
        </Link>
      </nav>
      <div className="site-options">
        <span className="mode-label">{liveLabel}</span>
        <button
          type="button"
          className="theme-toggle"
          aria-label={themeAction}
          title={themeAction}
          onClick={onToggleTheme}
        >
          <svg
            aria-hidden="true"
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {theme === 'dark' ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
              </>
            ) : (
              <path d="M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z" />
            )}
          </svg>
        </button>
      </div>
    </header>
  );
}
