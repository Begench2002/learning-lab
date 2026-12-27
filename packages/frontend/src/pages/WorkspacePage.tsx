import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
  ListTree,
  MessagesSquare,
  NotebookPen,
  PencilRuler,
} from 'lucide-react';
import { rememberLesson } from '../lib/recent';
import { NoteEditor } from '../components/NoteEditor';
import { CourseMaterials } from '../components/CourseMaterials';
import { classInfo, lessonUrl, workspaceUrl } from '../lib/catalog';
import { DrawingCanvas } from '../interactive/DrawingCanvas';
import { PracticeContext, type PracticeHandler } from '../interactive/practice';
import { useCallback, useRef, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  chapterProgressPercent,
  findLesson,
  workspaceProgressPercent,
  type Workspace,
} from '@learning-lab/shared';
import { LessonContent } from '../components/LessonContent';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { StudyPanel } from '../components/StudyPanel';
import { TutorPanel } from '../components/TutorPanel';
import {
  getPreferences,
  getProgress,
  getWorkspace,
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
  const [loadFailed, setLoadFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [progressFailed, setProgressFailed] = useState(false);

  type Panel = 'outline' | 'tutor';
  const [panel, setPanel] = useState<Panel | null>(null);
  const [panelError, setPanelError] = useState(false);
  const outlineButton = useRef<HTMLButtonElement>(null);
  const tutorButton = useRef<HTMLButtonElement>(null);
  const [focusOnOpen, setFocusOnOpen] = useState(false);
  const restoreFocus = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!panel) {
      restoreFocus.current?.focus();
      restoreFocus.current = null;
    }
  }, [panel]);
  const [selectedText, setSelectedText] = useState('');
  const [activity, setActivity] = useState('');

  const found = workspace ? findLesson(workspace, lessonId) : null;

  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    void seedSampleWorkspaces()
      .then(async () => {
        const [item, rows, prefs] = await Promise.all([
          getWorkspace(workspaceId),
          getProgress(workspaceId),
          getPreferences(),
        ]);
        if (!active) return;
        if (item && findLesson(item, lessonId)) rememberLesson(workspaceId, lessonId);
        setWorkspace(item ?? null);
        setProgressRows(rows);
        setCompleted(rows.some((row) => row.lessonId === lessonId && row.completed));
        if (window.innerWidth > 1100) {
          setPanel(prefs.rightPanelOpen ? 'tutor' : prefs.leftPanelOpen ? 'outline' : null);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, lessonId, retry]);

  function showPanel(next: Panel | null) {
    setFocusOnOpen(true);
    if (!next && panel) {
      const button = panel === 'tutor' ? tutorButton : outlineButton;
      restoreFocus.current = button.current;
    }
    setPanel(next);
    if (next !== 'tutor') setSelectedText('');
    if (window.innerWidth > 1100) {
      void savePreferences({
        leftPanelOpen: next === 'outline',
        rightPanelOpen: next === 'tutor',
      }).catch(() => setPanelError(true));
    }
  }

  const overall = useMemo(
    () => (workspace ? workspaceProgressPercent(workspace, progressRows) : 0),
    [workspace, progressRows],
  );

  if (loadFailed)
    return (
      <main className="page-width directory">
        <p role="alert">
          Couldn’t open your lesson.{' '}
          <button className="text-link" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </button>
        </p>
      </main>
    );
  if (!loaded) return <main className="p-8">Loading lesson…</main>;
  if (!workspace || !found) {
    return (
      <main className="page-width directory">
        <h1>Lesson unavailable</h1>
        <p>This lesson isn’t in the current course outline.</p>
        <Link className="text-link" to={workspace ? workspaceUrl(workspace.id) : '/'}>
          Go back
        </Link>
      </main>
    );
  }

  const context = classInfo(workspace);
  const lessons = workspace.chapters.flatMap((chapter) => chapter.lessons);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  return (
    <main
      className="studio"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && panel) {
          event.preventDefault();
          showPanel(null);
        }
      }}
    >
      <div className="tools">
        <Link
          to={workspaceUrl(workspace.id)}
          className="back-link course-back"
          title={workspace.title}
        >
          <ArrowLeft />
          <span>{workspace.title}</span>
        </Link>
        <ProvenanceBadge provenance={workspace.provenance} />
        <span className="muted lesson-count">
          {index + 1} of {lessons.length} · {overall}% complete
        </span>
        <span className="grow" />
        <button
          ref={outlineButton}
          className="btn"
          aria-expanded={panel === 'outline'}
          onClick={() => showPanel(panel === 'outline' ? null : 'outline')}
        >
          <ListTree />
          Outline &amp; notes
        </button>
        <button className="btn" aria-expanded={pad} onClick={() => setPad(!pad)}>
          <PencilRuler />
          Scratchpad
        </button>
        <button
          ref={tutorButton}
          className="btn"
          aria-expanded={panel === 'tutor'}
          onClick={() => showPanel(panel === 'tutor' ? null : 'tutor')}
        >
          <MessagesSquare />
          Ask tutor
        </button>
      </div>
      {panelError && <p role="alert">Couldn’t save your panel preference on this device.</p>}
      <div className="workspace-grid">
        {panel === 'outline' && (
          <StudyPanel
            title="Outline and notes"
            onClose={() => showPanel(null)}
            focusOnOpen={focusOnOpen}
          >
            <div className="lesson-notes">
              <h3>
                <NotebookPen />
                Lesson notes
              </h3>
              <NoteEditor workspaceId={workspaceId} lessonId={lessonId} />
            </div>
            <div className="outline-list">
              <h3>
                <ListTree />
                Course outline
              </h3>
              {workspace.chapters.map((chapter, i) => (
                <details key={chapter.id} open={chapter.lessons.some((l) => l.id === lessonId)}>
                  <summary>
                    <span>
                      {i + 1}. {chapter.title}
                    </span>
                    <small>{chapterProgressPercent(chapter, workspace.id, progressRows)}%</small>
                    <ChevronDown />
                  </summary>
                  {chapter.lessons.map((lesson) => {
                    const done = progressRows.some(
                      (row) => row.lessonId === lesson.id && row.completed,
                    );
                    return (
                      <Link
                        key={lesson.id}
                        to={lessonUrl(workspace.id, lesson.id)}
                        aria-current={lesson.id === lessonId ? 'page' : undefined}
                      >
                        {done ? <CheckCircle2 aria-label="Completed" /> : <Circle />}
                        {lesson.title}
                      </Link>
                    );
                  })}
                </details>
              ))}
            </div>
            <CourseMaterials workspace={workspace} />
          </StudyPanel>
        )}

        <section className="lesson-stage">
          {context && <p className="class-context">{context}</p>}
          {pad && (
            <DrawingCanvas
              workspaceId={workspaceId}
              lessonId={lessonId}
              spec={{
                type: 'drawing-canvas',
                id: '__lesson-pad',
                title: 'Scratchpad',
                background: 'grid',
              }}
            />
          )}
          <PracticeContext.Provider value={register}>
            <LessonContent
              workspace={workspace}
              lesson={found.lesson}
              onActivity={setActivity}
              onExplainSelection={(text) => {
                setSelectedText(text);
                showPanel('tutor');
              }}
            />
          </PracticeContext.Provider>
          <div className="lesson-finish">
            <label>
              <input
                type="checkbox"
                checked={completed}
                onChange={(event) => {
                  const next = event.target.checked;
                  setCompleted(next);
                  void setLessonCompleted(workspace.id, lessonId, next)
                    .then(() => getProgress(workspaceId))
                    .then((rows) => {
                      setProgressRows(rows);
                      setProgressFailed(false);
                    })
                    .catch(() => {
                      setCompleted(!next);
                      setProgressFailed(true);
                    });
                }}
              />
              Mark lesson complete
            </label>
            {progressFailed && <p role="alert">Couldn’t update progress. Try again.</p>}
            <nav aria-label="Lesson navigation">
              {index > 0 && (
                <Link className="btn" to={lessonUrl(workspaceId, lessons[index - 1].id)}>
                  <ArrowLeft />
                  Previous
                </Link>
              )}
              {lessons[index + 1] && (
                <Link
                  className="btn btn-primary"
                  to={lessonUrl(workspaceId, lessons[index + 1].id)}
                >
                  Next lesson
                  <ArrowRight />
                </Link>
              )}
              {!lessons[index + 1] && (
                <Link className="btn btn-primary" to={workspaceUrl(workspace.id)}>
                  Review course
                  <ArrowRight />
                </Link>
              )}
            </nav>
          </div>
        </section>

        <TutorPanel
          workspace={workspace}
          lesson={found.lesson}
          selectedText={selectedText}
          learnerActivity={activity}
          collapsed={panel !== 'tutor'}
          focusOnOpen={focusOnOpen}
          onClearSelection={() => setSelectedText('')}
          onPractice={(action) => practice.current?.(action)}
          onClose={() => showPanel(null)}
        />
      </div>
    </main>
  );
}
