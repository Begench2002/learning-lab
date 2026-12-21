import { BstLesson } from './cse100/bst/Lesson';
import { Cse100 } from './cse100/Cse100';
import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppHeader } from './components/AppHeader';
import { fetchHealth } from './lib/api';
import { HomePage } from './pages/HomePage';
import { RoadmapPage } from './pages/RoadmapPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { getPreferences, savePreferences, seedSampleWorkspaces } from './storage/db';

function resolveTheme(preference: 'light' | 'dark' | 'system'): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [liveLabel, setLiveLabel] = useState('Checking tutor mode…');

  useEffect(() => {
    void seedSampleWorkspaces();
    getPreferences().then((prefs) => {
      const resolved = resolveTheme(prefs.theme);
      setTheme(resolved);
      document.documentElement.classList.toggle('dark', resolved === 'dark');
    });
    fetchHealth()
      .then((health) => {
        setLiveLabel(health.liveAi && health.liveSearch ? 'Live AI ready' : 'Sample and offline mode');
      })
      .catch(() => setLiveLabel('Backend unavailable — local samples still work'));
  }, []);

  async function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    const prefs = await getPreferences();
    await savePreferences({ ...prefs, theme: next });
  }

  return (
    <HashRouter>
      <div className="app-shell">
        <AppHeader theme={theme} onToggleTheme={() => void toggleTheme()} liveLabel={liveLabel} />
        <Routes>
          <Route path="/cse100/bst" element={<BstLesson />} />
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
