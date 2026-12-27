import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Cloud,
  Command,
  HardDrive,
  Layers3,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Sun,
} from 'lucide-react';
import { searchResults, useCatalog } from '../lib/catalog';
import { Dialog } from './Dialog';
import mark from '../art/mark.svg';

function SearchLibrary({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const { paths, error, reload } = useCatalog();
  const navigate = useNavigate();
  const results = searchResults(paths ?? [], query);
  return (
    <Dialog title="Search library" onClose={onClose} className="find-dialog">
      <label className="search-field">
        <Search />
        <input
          data-focus
          aria-label="Search courses and lessons"
          type="search"
          autoComplete="off"
          value={query}
          placeholder="Topic, course, university or professor"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && results.length) {
              onClose();
              navigate(results[0].url);
            }
          }}
        />
      </label>
      <div className="find-list">
        <span className="sr-only" role="status">
          {results.length} {results.length === 1 ? 'result' : 'results'}
        </span>
        {error && (
          <p role="alert">
            Saved lessons are unavailable.{' '}
            <button className="text-link" onClick={reload}>
              Try again
            </button>
          </p>
        )}
        {!results.length && paths && (
          <p className="muted">
            No match in your library. Try a shorter name or start a new topic.
          </p>
        )}
        {results.map((r) => (
          <Link key={r.url} to={r.url} onClick={onClose}>
            <span className="small-icon">
              {r.category === 'Course' ? <BookOpen /> : <Layers3 />}
            </span>
            <span>
              <strong>{r.title}</strong>
              <small>{r.detail}</small>
            </span>
            <ChevronRight />
          </Link>
        ))}
      </div>
      <div className="find-footer">
        <span className="muted">Search stays on this device.</span>
        <Link to="/?new=topic" onClick={onClose}>
          Start a topic <ArrowUpRight />
        </Link>
      </div>
    </Dialog>
  );
}

const modes = {
  checking: {
    label: 'Checking…',
    title: 'Checking tutor mode…',
    info: 'Checking whether a tutor and search are available.',
  },
  live: {
    label: 'Live AI',
    title: 'Live AI ready',
    info: 'The server reports that tutoring and web search are available.',
  },
  ai: {
    label: 'AI only',
    title: 'AI without web search',
    info: 'The server reports that AI is available. It cannot look up new sources.',
  },
  search: {
    label: 'Search only',
    title: 'Web search without AI',
    info: 'The server can look up public materials. New topics open as demo outlines.',
  },
  local: {
    label: 'Local mode',
    title: 'Sample and offline mode',
    info: 'Sample courses and the UC San Diego guide work without live AI. Other topics may open as demo outlines.',
  },
};
export type ServiceMode = keyof typeof modes;

export function AppHeader({
  theme,
  onToggleTheme,
  service,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  service: ServiceMode;
}) {
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState<'search' | 'menu' | 'about' | null>(null);
  const themeAction = theme === 'dark' ? 'Light mode' : 'Dark mode';
  const mode = modes[service];
  useEffect(() => setOpen(null), [pathname, search]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        !event.defaultPrevented &&
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        setOpen('search');
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  const close = () => setOpen(null);
  const inPractice =
    pathname === '/practice' ||
    pathname === '/cse100/practice' ||
    new URLSearchParams(search).has('activity');
  const nav = (
    <nav aria-label="Main" onClick={close}>
      <Link
        to="/"
        aria-current={
          pathname === '/'
            ? 'page'
            : !inPractice && pathname !== '/notebook'
              ? 'location'
              : undefined
        }
      >
        <BookOpen />
        Library
      </Link>
      <Link
        to="/practice"
        aria-current={pathname === '/practice' ? 'page' : inPractice ? 'location' : undefined}
      >
        <Layers3 />
        Practice
      </Link>
      <NavLink to="/notebook">
        <NotebookPen />
        Notebook
      </NavLink>
    </nav>
  );
  const status = (
    <button
      type="button"
      className="service-mode"
      aria-label={mode.label + ' · ' + mode.title}
      title={mode.title}
      onClick={() => setOpen('about')}
    >
      {service === 'ai' || service === 'search' || service === 'live' ? <Cloud /> : <HardDrive />}
      <span aria-hidden="true">{mode.label}</span>
      <span className="sr-only">{mode.title}</span>
    </button>
  );
  return (
    <>
      <a
        className="skip-site"
        href={location.hash || '#/'}
        onClick={(e) => {
          e.preventDefault();
          const main = document.querySelector('main');
          if (main) {
            main.tabIndex = -1;
            main.focus();
          }
        }}
      >
        Skip to content
      </a>
      <header className="site-head">
        <div className="site-bar">
          <Link to="/" className="brand" onClick={close}>
            <img src={mark} alt="" />
            Learning Lab
          </Link>
          <div className="wide-nav">{nav}</div>
          <div className="site-options">
            <button
              type="button"
              aria-label="Search library"
              aria-keyshortcuts="Meta+k Control+k"
              className="open-find"
              onClick={() => setOpen('search')}
            >
              <Search />
              <span>Search</span>
              <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? <Command /> : 'Ctrl '}K</kbd>
            </button>
            <button
              className="icon-button"
              aria-label={themeAction}
              title={themeAction}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
            <div className="wide-status">{status}</div>
            <button
              className="icon-button menu-toggle"
              aria-label="Open navigation"
              onClick={() => setOpen('menu')}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {open === 'search' && <SearchLibrary onClose={close} />}
      {open === 'menu' && (
        <Dialog title="Navigation" onClose={close} className="menu-sheet">
          {nav}
          {status}
        </Dialog>
      )}
      {open === 'about' && (
        <Dialog title="Learning on this device" onClose={close}>
          <div className="mode-explainer">
            <h3>{mode.title}</h3>
            <p>{mode.info}</p>
            <h3>Saved in your browser</h3>
            <p>
              Notes, progress and drawings stay here. Clearing site data or using a different
              browser changes what you see.
            </p>
            <p>
              Opening a course needs no university login. Check your instructor’s policy before
              asking for help on graded work.
            </p>
          </div>
        </Dialog>
      )}
    </>
  );
}
