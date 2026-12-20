import { Link } from 'react-router-dom';

export function AppHeader({
  theme,
  onToggleTheme,
  liveLabel,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  liveLabel: string;
}) {
  return (
    <header className="flex items-center justify-between gap-4 px-5 py-4">
      <Link to="/" className="no-underline" style={{ color: 'var(--ink)' }}>
        <div className="serif text-2xl">Learning Lab</div>
        <div className="muted text-sm">Structured lessons, interactives, and a tutor that stays with the page</div>
      </Link>
      <div className="flex items-center gap-2">
        <span className="muted text-sm hidden sm:inline">{liveLabel}</span>
        <button className="btn" onClick={onToggleTheme}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </header>
  );
}
