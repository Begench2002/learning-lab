import { useEffect, useMemo, useState } from 'react';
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
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [completed, setCompleted] = useState(false);
  const [progressRows, setProgressRows] = useState<Awaited<ReturnType<typeof getProgress>>>([]);
  const [note, setNote] = useState('');
  const [noteReady, setNoteReady] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [selectedText, setSelectedText] = useState('');
  const [activity, setActivity] = useState('');

  const found = workspace ? findLesson(workspace, lessonId) : null;

  async function load() {
    await seedSampleWorkspaces();
    const item = await getWorkspace(workspaceId);
    setWorkspace(item ?? null);
    const rows = await getProgress(workspaceId);
    setProgressRows(rows);
    setCompleted(rows.some((row) => row.lessonId === lessonId && row.completed));
    setNoteReady(false);
    const storedNote = await getNote(workspaceId, lessonId);
    setNote(storedNote?.body ?? '');
    setNoteReady(true);
    const prefs = await getPreferences();
    setLeftOpen(prefs.leftPanelOpen);
    setRightOpen(prefs.rightPanelOpen);
  }

  useEffect(() => {
    void load();
  }, [workspaceId, lessonId]);

  useEffect(() => {
    if (!noteReady || !workspace) return;
    const timer = window.setTimeout(() => {
      void saveNote(workspace.id, note, lessonId);
    }, 250);
    const flush = () => {
      void saveNote(workspace.id, note, lessonId);
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, [note, noteReady, workspace, lessonId]);

  const overall = useMemo(
    () => (workspace ? workspaceProgressPercent(workspace, progressRows) : 0),
    [workspace, progressRows],
  );

  if (!workspace || !found) {
    return <main className="p-8">Lesson not found.</main>;
  }

  const gridClass = [
    'workspace-grid',
    leftOpen ? '' : 'left-collapsed',
    rightOpen ? '' : 'right-collapsed',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main className="px-3 pb-4">
      <div className="mb-3 flex flex-wrap items-center gap-2 px-2">
        <Link to={`/workspace/${workspace.id}`} className="btn no-underline">
          Roadmap
        </Link>
        <ProvenanceBadge provenance={workspace.provenance} />
        <span className="muted text-sm">{overall}% complete</span>
      </div>
      <div className={gridClass}>
        {leftOpen ? (
          <aside className="panel overflow-auto p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">Course</h2>
              <button
                className="btn"
                onClick={() => {
                  setLeftOpen(false);
                  void savePreferences({ theme: 'system', leftPanelOpen: false, rightPanelOpen: rightOpen });
                }}
              >
                Hide
              </button>
            </div>
            <p className="muted mt-2 text-sm">{workspace.title}</p>
            <div className="mt-4 space-y-4">
              {workspace.chapters.map((chapter) => (
                <div key={chapter.id}>
                  <div className="flex justify-between gap-2 text-sm">
                    <strong>{chapter.title}</strong>
                    <span className="muted">{chapterProgressPercent(chapter, workspace.id, progressRows)}%</span>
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
                onChange={(event) => setNote(event.target.value)}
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
            <button className="btn" onClick={() => setLeftOpen(true)}>
              Course
            </button>
          </aside>
        )}

        <section className="panel overflow-auto p-5">
          <LessonContent
            workspace={workspace}
            lesson={found.lesson}
            onActivity={setActivity}
            onExplainSelection={(text) => {
              setSelectedText(text);
              setRightOpen(true);
            }}
          />
          <label className="mt-6 flex items-center gap-2">
            <input
              type="checkbox"
              checked={completed}
              onChange={(event) => {
                const next = event.target.checked;
                setCompleted(next);
                void setLessonCompleted(workspace.id, lessonId, next).then(load);
              }}
            />
            Mark lesson complete
          </label>
        </section>

        <TutorPanel
          workspace={workspace}
          lesson={found.lesson}
          selectedText={selectedText}
          learnerActivity={activity}
          collapsed={!rightOpen}
          onToggle={() => {
            const next = !rightOpen;
            setRightOpen(next);
            void savePreferences({ theme: 'system', leftPanelOpen: leftOpen, rightPanelOpen: next });
          }}
        />
      </div>
    </main>
  );
}
