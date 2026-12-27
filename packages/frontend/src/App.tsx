import { BstLesson } from './cse100/bst/Lesson';
import { Cse100 } from './cse100/Cse100';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppHeader } from './components/AppHeader';
import { fetchHealth } from './lib/api';
import { HomePage } from './pages/HomePage';
import { RoadmapPage } from './pages/RoadmapPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { getPreferences, savePreferences } from './storage/db';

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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (window.scrollY) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const changedTheme = useRef(false);
  const [themeError, setThemeError] = useState(false);
  const [liveLabel, setLiveLabel] = useState('Checking tutor mode…');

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
        setLiveLabel(health.liveAi && health.liveSearch ? 'Live AI ready' : 'Sample and offline mode');
      })
      .catch(() => setLiveLabel('Backend unavailable — local samples still work'));
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <div className="app-shell">
        <AppHeader
          theme={theme}
          onToggleTheme={() => changeTheme(theme === 'dark' ? 'light' : 'dark')}
          liveLabel={liveLabel}
        />
        {themeError && (
          <p className="text-center" role="alert">
            Theme changed for this visit only.
          </p>
        )}
        <Routes>
          <Route path="/cse100/bst" element={<BstLesson />} />
          <Route
            path="/cse100/practice"
            element={
              <Suspense
                fallback={
                  <p role="status" className="text-center">
                    Opening practice…
                  </p>
                }
              >
                <Practice />
              </Suspense>
            }
          />
          <Route path="/cse100/:lab?" element={<Cse100 />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/workspace/:workspaceId" element={<RoadmapPage />} />
          <Route path="/workspace/:workspaceId/lesson/:lessonId" element={<WorkspacePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </HashRouter>
  );
}
