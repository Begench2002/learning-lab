import { DrawingCanvas } from '../interactive/DrawingCanvas';
import { PracticeContext, type PracticeHandler } from '../interactive/practice';
import { useCallback, useRef, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  chapterProgressPercent,
  findLesson,
  workspaceProgressPercent,
  type Workspace,
} from '@learning-lab/shared';
import { LessonContent } from '../components/LessonContent';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { TutorPanel } from '../components/TutorPanel';
import {
  getNote,
  getPreferences,
  getProgress,
  getWorkspace,
  saveNote,
  savePreferences,
  seedSampleWorkspaces,
  setLessonCompleted,
} from '../storage/db';

export function WorkspacePage() {
  const { workspaceId = '', lessonId = '' } = useParams();
  return (
    <LessonSession
      key={JSON.stringify([workspaceId, lessonId])}
      workspaceId={workspaceId}
      lessonId={lessonId}
    />
  );
}

function LessonSession({ workspaceId, lessonId }: { workspaceId: string; lessonId: string }) {
  const [pad, setPad] = useState(false);
  const practice = useRef<PracticeHandler | null>(null);
  const register = useCallback((handler: PracticeHandler | null) => {
    practice.current = handler;
  }, []);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [completed, setCompleted] = useState(false);
  const [progressRows, setProgressRows] = useState<Awaited<ReturnType<typeof getProgress>>>([]);
  const [note, setNote] = useState('');

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [selectedText, setSelectedText] = useState('');
  const [activity, setActivity] = useState('');

  const found = workspace ? findLesson(workspace, lessonId) : null;

  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    void seedSampleWorkspaces().then(async () => {
      const [item, rows, saved, prefs] = await Promise.all([
        getWorkspace(workspaceId),
        getProgress(workspaceId),
        getNote(workspaceId, lessonId),
        getPreferences(),
      ]);
      if (!active) return;
      setWorkspace(item ?? null);
      setProgressRows(rows);
      setCompleted(rows.some((row) => row.lessonId === lessonId && row.completed));
      setNote(saved?.body ?? '');
      setLeftOpen(prefs.leftPanelOpen && window.innerWidth > 1100);
      setRightOpen(prefs.rightPanelOpen && window.innerWidth > 1100);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [workspaceId, lessonId]);

  function panels(left: boolean, right: boolean) {
    if (window.innerWidth <= 1100) {
      setLeftOpen(left && (!right || rightOpen));
      setRightOpen(right && (!left || leftOpen));
      return;
    }
    setLeftOpen(left);
    setRightOpen(right);
    void getPreferences().then((prefs) =>
      savePreferences({ ...prefs, leftPanelOpen: left, rightPanelOpen: right }),
    );
  }

  const overall = useMemo(
    () => (workspace ? workspaceProgressPercent(workspace, progressRows) : 0),
    [workspace, progressRows],
  );

  if (!loaded) return <main className="p-8">Loading lesson…</main>;
  if (!workspace || !found) {
    return <main className="p-8">Lesson not found.</main>;
  }

  const lessons = workspace.chapters.flatMap((chapter) => chapter.lessons);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  const gridClass = ['workspace-grid', leftOpen ? '' : 'left-collapsed', rightOpen ? '' : 'right-collapsed']
    .filter(Boolean)
    .join(' ');

  return (
    <main
      className="studio"
      onKeyDown={(event) => {
        if (event.key === 'Escape') panels(false, false);
      }}
    >
      <div className="tools">
        <div className="tool-group">
          <Link to={`/workspace/${workspace.id}`} className="btn no-underline">
            ← Roadmap
          </Link>
          <ProvenanceBadge provenance={workspace.provenance} />
          <span className="muted text-sm">
            {index + 1} / {lessons.length} · {overall}% complete
          </span>
        </div>
        <span className="grow" />
        <div className="tool-group">
          <button className="btn" aria-expanded={leftOpen} onClick={() => panels(!leftOpen, rightOpen)}>
            Outline &amp; notes
          </button>
          <button className="btn" aria-expanded={pad} onClick={() => setPad(!pad)}>
            Scratchpad
          </button>
          <button className="btn" aria-expanded={rightOpen} onClick={() => panels(leftOpen, !rightOpen)}>
            Ask tutor
          </button>
          <button
            className="btn focus-toggle"
            onClick={() => panels(!leftOpen && !rightOpen, !leftOpen && !rightOpen)}
          >
            {!leftOpen && !rightOpen ? 'Show panels' : 'Focus mode'}
          </button>
        </div>
      </div>
      <div className={gridClass}>
        {leftOpen ? (
          <aside className="panel outline-panel overflow-auto p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">Course</h2>
              <button className="btn" onClick={() => panels(false, rightOpen)}>
                Hide
              </button>
            </div>
            <p className="muted mt-2 text-sm">{workspace.title}</p>
            <div className="mt-4 space-y-4">
              {workspace.chapters.map((chapter) => (
                <div key={chapter.id}>
                  <div className="flex justify-between gap-2 text-sm">
                    <strong>{chapter.title}</strong>
                    <span className="muted">
                      {chapterProgressPercent(chapter, workspace.id, progressRows)}%
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {chapter.lessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        to={`/workspace/${workspace.id}/lesson/${lesson.id}`}
                        className="block rounded-xl px-2 py-1 no-underline"
                        style={{
                          color: 'var(--ink)',
                          background: lesson.id === lessonId ? 'var(--accent-soft)' : 'transparent',
                        }}
                      >
                        {lesson.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <h3 className="text-lg">Notes</h3>
              <textarea
                className="textarea mt-2 min-h-32"
                value={note}
                aria-label="Lesson notes"
                onChange={(event) => {
                  setNote(event.target.value);
                  void saveNote(workspaceId, event.target.value, lessonId);
                }}
              />
            </div>
            <div className="mt-6">
              <h3 className="text-lg">Resources</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {workspace.uploads.map((upload) => (
                  <li key={upload.id}>{upload.name}</li>
                ))}
                {workspace.links.map((link) => (
                  <li key={link.id}>
                    <a href={link.url} target="_blank" rel="noreferrer">
                      {link.title || link.url}
                    </a>
                  </li>
                ))}
                {workspace.sources.map((source) => (
                  <li key={source.id}>
                    <a href={source.url} target="_blank" rel="noreferrer">
                      {source.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        ) : (
          <aside className="panel flex items-start justify-center p-2">
            <button className="btn" onClick={() => panels(true, rightOpen)}>
              Course
            </button>
          </aside>
        )}

        <section className="lesson-stage">
          {pad && (
            <DrawingCanvas
              workspaceId={workspaceId}
              lessonId={lessonId}
              spec={{ type: 'drawing-canvas', id: '__lesson-pad', title: 'Scratchpad', background: 'grid' }}
            />
          )}
          <PracticeContext.Provider value={register}>
            <LessonContent
              workspace={workspace}
              lesson={found.lesson}
              onActivity={setActivity}
              onExplainSelection={(text) => {
                setSelectedText(text);
                setRightOpen(true);
                if (window.innerWidth <= 1100) setLeftOpen(false);
              }}
            />
          </PracticeContext.Provider>
          <label className="complete-row flex items-center gap-2">
            <input
              type="checkbox"
              checked={completed}
              onChange={(event) => {
                const next = event.target.checked;
                setCompleted(next);
                void setLessonCompleted(workspace.id, lessonId, next)
                  .then(() => getProgress(workspaceId))
                  .then(setProgressRows);
              }}
            />
            Mark lesson complete
          </label>
          <nav className="lesson-nav flex flex-wrap justify-between gap-2" aria-label="Lesson navigation">
            {index > 0 && (
              <Link className="btn" to={`/workspace/${workspaceId}/lesson/${lessons[index - 1].id}`}>
                ← Previous
              </Link>
            )}
            {lessons[index + 1] && (
              <Link
                className="btn btn-primary"
                to={`/workspace/${workspaceId}/lesson/${lessons[index + 1].id}`}
              >
                Next lesson →
              </Link>
            )}
          </nav>
        </section>

        <TutorPanel
          workspace={workspace}
          lesson={found.lesson}
          selectedText={selectedText}
          learnerActivity={activity}
          collapsed={!rightOpen}
          onPractice={(action) => practice.current?.(action)}
          onToggle={() => panels(leftOpen, !rightOpen)}
        />
      </div>
    </main>
  );
}
