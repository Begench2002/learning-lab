import { Component, type ReactNode, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppHeader, type ServiceMode } from './components/AppHeader';
import { fetchHealth } from './lib/api';
import { HomePage } from './pages/HomePage';
import { getPreferences, savePreferences } from './storage/db';

// Keep the code editor, diagrams and math renderer out of the library download.
const BstLesson = lazy(() => import('./cse100/bst/Lesson').then((m) => ({ default: m.BstLesson })));
const Cse100 = lazy(() => import('./cse100/Cse100').then((m) => ({ default: m.Cse100 })));
const CseCourse = lazy(() => import('./pages/CseCourse').then((m) => ({ default: m.CseCourse })));
const PracticePage = lazy(() =>
  import('./pages/PracticePage').then((m) => ({ default: m.PracticePage })),
);
const NotebookPage = lazy(() =>
  import('./pages/NotebookPage').then((m) => ({ default: m.NotebookPage })),
);
const RoadmapPage = lazy(() =>
  import('./pages/RoadmapPage').then((m) => ({ default: m.RoadmapPage })),
);
const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage').then((m) => ({ default: m.WorkspacePage })),
);
const Practice = lazy(() =>
  import('./cse100/practice/Practice').then(({ Practice }) => ({ default: Practice })),
);

function resolveTheme(preference: 'light' | 'dark' | 'system'): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// A reload can interrupt an IndexedDB transaction. Hold only the in-flight
// theme choice in this tab until the preferences store has committed it.
const pendingThemeKey = 'learning-lab:pending-theme';
function pendingTheme() {
  try {
    const value = sessionStorage.getItem(pendingThemeKey);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

class PageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page-width directory">
        <h1>This page couldn’t open</h1>
        <p role="alert" className="my-4">
          Check your connection and reload the page to try again.
        </p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </main>
    );
  }
}

function StudyRoutes() {
  const { pathname } = useLocation();
  return (
    <PageBoundary key={pathname}>
      <Suspense
        fallback={
          <main className="page-width directory">
            <p role="status">Opening your study space…</p>
          </main>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/notebook" element={<NotebookPage />} />
          <Route path="/cse100/bst" element={<BstLesson />} />
          <Route path="/cse100/practice" element={<Practice />} />
          <Route path="/cse100" element={<CseCourse />} />
          <Route path="/cse100/:lab" element={<Cse100 />} />
          <Route path="/workspace/:workspaceId" element={<RoadmapPage />} />
          <Route path="/workspace/:workspaceId/lesson/:lessonId" element={<WorkspacePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </PageBoundary>
  );
}

function PageNavigation() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (window.scrollY) window.scrollTo(0, 0);
    const names: Record<string, string> = {
      '/': 'Library',
      '/practice': 'Practice',
      '/notebook': 'Notebook',
      '/cse100': 'Advanced Data Structures',
      '/cse100/bst': 'Tree search in C++',
      '/cse100/practice': 'CSE 100 practice',
      '/cse100/access': 'Arrays and lists',
      '/cse100/search': 'Search cost',
      '/cse100/trees': 'Search trees',
    };
    document.title =
      (names[pathname] ?? (pathname.includes('/lesson/') ? 'Lesson' : 'Course')) +
      ' · Learning Lab';
  }, [pathname]);
  return null;
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const changedTheme = useRef(false);
  const [themeError, setThemeError] = useState(false);
  const [service, setService] = useState<ServiceMode>('checking');

  function changeTheme(next: 'light' | 'dark') {
    changedTheme.current = true;
    setTheme(next);
    try {
      sessionStorage.setItem(pendingThemeKey, next);
    } catch {
      // IndexedDB may be available even if session storage is disabled.
    }
    void savePreferences({ theme: next })
      .then(() => {
        setThemeError(false);
        if (pendingTheme() === next) sessionStorage.removeItem(pendingThemeKey);
      })
      .catch(() => setThemeError(true));
  }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const pending = pendingTheme();
    if (pending && !changedTheme.current) {
      changeTheme(pending);
    } else {
      getPreferences()
        .then((prefs) => {
          if (!changedTheme.current) setTheme(resolveTheme(prefs.theme));
        })
        .catch(() => {
          if (!changedTheme.current) setTheme(resolveTheme('system'));
        });
    }
    fetchHealth()
      .then((health) => {
        if (health.liveAi === true) setService(health.liveSearch === true ? 'live' : 'ai');
        else setService(health.liveSearch === true ? 'search' : 'local');
      })
      .catch(() => setService('local'));
  }, []);

  return (
    <HashRouter>
      <PageNavigation />
      <div className="app-shell">
        <AppHeader
          theme={theme}
          onToggleTheme={() => changeTheme(theme === 'dark' ? 'light' : 'dark')}
          service={service}
        />
        {themeError && (
          <p className="text-center" role="alert">
            Theme changed for this visit only.
          </p>
        )}
        <StudyRoutes />
      </div>
    </HashRouter>
  );
}
