import { Signal } from '../components/Signal';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  chapterProgressPercent,
  createId,
  lessonCount,
  flattenLessons,
  workspaceProgressPercent,
  type Chapter,
  type Lesson,
  type Workspace,
} from '@learning-lab/shared';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { getProgress, getWorkspace, saveWorkspace, seedSampleWorkspaces } from '../storage/db';

export function RoadmapPage() {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [rows, setRows] = useState<Awaited<ReturnType<typeof getProgress>>>([]);
  const [editing, setEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setEditing(false);
    void seedSampleWorkspaces().then(async () => {
      const [item, progress] = await Promise.all([getWorkspace(workspaceId), getProgress(workspaceId)]);
      if (!active) return;
      setWorkspace(item ?? null);
      setRows(progress);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function persist(next: Workspace) {
    setWorkspace(next);
    await saveWorkspace(next);
  }

  if (!loaded) return <main className="p-8">Loading roadmap…</main>;
  if (!workspace) {
    return <main className="p-8">Workspace not found.</main>;
  }

  const lessons = flattenLessons(workspace).map((item) => item.lesson);
  const done = new Set(rows.filter((row) => row.completed).map((row) => row.lessonId));
  const remaining = lessons.filter((lesson) => !done.has(lesson.id));
  const nextLesson = remaining[0] ?? lessons[0];
  const minutes = remaining.reduce((total, lesson) => total + lesson.estimatedMinutes, 0);
  const progress = workspaceProgressPercent(workspace, rows);
  const lessonUrl = (id: string) => `/workspace/${workspaceId}/lesson/${id}`;

  function updateChapter(chapterId: string, updater: (chapter: Chapter) => Chapter) {
    void persist({
      ...workspace!,
      chapters: workspace!.chapters.map((chapter) => (chapter.id === chapterId ? updater(chapter) : chapter)),
    });
  }

  return (
    <main className="roadmap mx-auto max-w-5xl px-5 pb-16">
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link to="/" className="btn no-underline">
          Home
        </Link>
        <ProvenanceBadge provenance={workspace.provenance} />
        <span className="muted">
          {progress}% complete · {lessonCount(workspace)} lessons
        </span>
      </div>
      <h1 className="mt-4 text-4xl">{workspace.title}</h1>
      <p className="muted mt-2 max-w-3xl">{workspace.summary}</p>
      {workspace.personalization && Object.values(workspace.personalization).some(Boolean) && (
        <p className="muted mt-2 text-sm">
          Personalized for{' '}
          {[
            workspace.personalization.courseName,
            workspace.personalization.university,
            workspace.personalization.professor,
            workspace.personalization.academicTerm,
            workspace.personalization.knowledgeLevel,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      {workspace.generationNotes && (
        <p className="muted mt-2 text-sm">{workspace.generationNotes.join(' ')}</p>
      )}

      {workspace.evidenceFlags.length > 0 && (
        <div className="mt-4 space-y-2">
          {workspace.evidenceFlags.map((flag) => (
            <div
              key={flag.claim + flag.detail}
              className="rounded-2xl p-3"
              style={{ background: 'var(--accent-soft)' }}
            >
              <strong>{flag.kind === 'conflict' ? 'Conflicting evidence' : 'Insufficient evidence'}:</strong>{' '}
              {flag.detail}
            </div>
          ))}
        </div>
      )}
      <div className="panel resume mt-5 flex flex-wrap items-center gap-5 p-5">
        <Signal />
        <div className="min-w-0 flex-1 basis-56">
          <p className="muted text-sm">
            {remaining.length
              ? minutes + ' min remaining'
              : lessons.length
                ? 'All lessons complete'
                : 'Add a lesson to get started'}
          </p>
          <h2 className="mt-1 text-2xl">{nextLesson?.title}</h2>
          <progress
            className="mt-3 block h-2 w-full"
            aria-label="Course progress"
            value={progress}
            max={100}
          />
        </div>
        {nextLesson && (
          <Link className="btn btn-primary no-underline" to={lessonUrl(nextLesson.id)}>
            {!remaining.length ? 'Review lessons' : progress ? 'Continue learning' : 'Start learning'} →
          </Link>
        )}
      </div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl">Learning path</h2>
        <button className="btn" aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {editing ? 'Done editing' : 'Edit roadmap'}
        </button>
      </div>

      {!editing ? (
        <div className="mt-4 space-y-3">
          {workspace.chapters.map((chapter, i) => (
            <details
              className="panel p-4"
              key={chapter.id}
              open={chapter.lessons.some((l) => l.id === nextLesson?.id)}
            >
              <summary className="cursor-pointer">
                <span className="serif text-xl">
                  {i + 1}. {chapter.title}
                </span>
                <span className="muted ml-3 text-sm">
                  {chapterProgressPercent(chapter, workspace.id, rows)}% complete
                </span>
              </summary>
              <p className="muted my-3">{chapter.summary}</p>
              {chapter.prerequisites.length > 0 && (
                <p className="muted text-sm">Prerequisites: {chapter.prerequisites.join(', ')}</p>
              )}
              <ul className="mb-3 list-disc pl-5 text-sm">
                {chapter.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              {chapter.lessons.map((lesson) => (
                <Link
                  key={lesson.id}
                  className="lesson-link"
                  to={lessonUrl(lesson.id)}
                  aria-current={lesson.id === remaining[0]?.id ? 'step' : undefined}
                >
                  <span aria-label={done.has(lesson.id) ? 'Completed' : 'Incomplete'}>
                    {done.has(lesson.id) ? '✓' : '○'}
                  </span>
                  <span className="flex-1">{lesson.title}</span>
                  <span className="muted text-sm">{lesson.estimatedMinutes} min</span> →
                </Link>
              ))}
            </details>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-6 flex gap-2">
            <button
              className="btn"
              onClick={() =>
                void persist({
                  ...workspace,
                  chapters: [
                    ...workspace.chapters,
                    {
                      id: createId('ch'),
                      title: 'New chapter',
                      summary: '',
                      objectives: [],
                      estimatedMinutes: 20,
                      prerequisites: [],
                      lessons: [],
                    },
                  ],
                })
              }
            >
              Add chapter
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {workspace.chapters.map((chapter, chapterIndex) => (
              <section key={chapter.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="input max-w-xl"
                    value={chapter.title}
                    onChange={(event) =>
                      updateChapter(chapter.id, (current) => ({ ...current, title: event.target.value }))
                    }
                  />
                  <span className="muted text-sm">
                    {chapterProgressPercent(chapter, workspace.id, rows)}% · {chapter.estimatedMinutes} min
                  </span>
                  <button
                    className="btn"
                    disabled={chapterIndex === 0}
                    onClick={() => {
                      const chapters = [...workspace.chapters];
                      [chapters[chapterIndex - 1], chapters[chapterIndex]] = [
                        chapters[chapterIndex],
                        chapters[chapterIndex - 1],
                      ];
                      void persist({ ...workspace, chapters });
                    }}
                  >
                    Up
                  </button>
                  <button
                    className="btn"
                    disabled={chapterIndex === workspace.chapters.length - 1}
                    onClick={() => {
                      const chapters = [...workspace.chapters];
                      [chapters[chapterIndex + 1], chapters[chapterIndex]] = [
                        chapters[chapterIndex],
                        chapters[chapterIndex + 1],
                      ];
                      void persist({ ...workspace, chapters });
                    }}
                  >
                    Down
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      if (!window.confirm(`Remove chapter “${chapter.title}”?`)) return;
                      void persist({
                        ...workspace,
                        chapters: workspace.chapters.filter((item) => item.id !== chapter.id),
                      });
                    }}
                  >
                    Remove chapter
                  </button>
                </div>
                <p className="muted mt-2">{chapter.summary}</p>
                {chapter.prerequisites.length > 0 && (
                  <p className="muted text-sm">Prerequisites: {chapter.prerequisites.join(', ')}</p>
                )}
                {chapter.objectives.length > 0 && (
                  <ul className="mt-2 list-disc pl-5">
                    {chapter.objectives.map((objective) => (
                      <li key={objective}>{objective}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 space-y-2">
                  {chapter.lessons.map((lesson, lessonIndex) => (
                    <LessonRow
                      key={lesson.id}
                      lesson={lesson}
                      onOpen={() => navigate(`/workspace/${workspace.id}/lesson/${lesson.id}`)}
                      onChange={(next) =>
                        updateChapter(chapter.id, (current) => ({
                          ...current,
                          lessons: current.lessons.map((item) => (item.id === lesson.id ? next : item)),
                        }))
                      }
                      onMove={(direction) => {
                        const lessons = [...chapter.lessons];
                        const target = lessonIndex + direction;
                        if (target < 0 || target >= lessons.length) return;
                        [lessons[lessonIndex], lessons[target]] = [lessons[target], lessons[lessonIndex]];
                        updateChapter(chapter.id, (current) => ({ ...current, lessons }));
                      }}
                      onRemove={() => {
                        if (!window.confirm(`Remove lesson “${lesson.title}”?`)) return;
                        updateChapter(chapter.id, (current) => ({
                          ...current,
                          lessons: current.lessons.filter((item) => item.id !== lesson.id),
                        }));
                      }}
                    />
                  ))}
                </div>
                <button
                  className="btn mt-3"
                  onClick={() =>
                    updateChapter(chapter.id, (current) => ({
                      ...current,
                      lessons: [
                        ...current.lessons,
                        {
                          id: createId('ls'),
                          title: 'New lesson',
                          summary: 'A blank lesson you can rename and study.',
                          objectives: [],
                          estimatedMinutes: 15,
                          prerequisites: [],
                          interactiveIds: [],
                          blocks: [
                            { type: 'heading', level: 2, text: 'New lesson' },
                            {
                              type: 'paragraph',
                              text: 'Add your own notes here, or ask the tutor to explain a concept.',
                            },
                          ],
                        },
                      ],
                    }))
                  }
                >
                  Add lesson
                </button>
              </section>
            ))}
          </div>
        </>
      )}
      <details className="panel mt-6 p-5">
        <summary className="cursor-pointer serif text-xl">
          Research sources ({workspace.sources.length})
        </summary>
        {workspace.sources.length === 0 ? (
          <p className="muted mt-2">No research sources are attached. Nothing was fabricated.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {workspace.sources.map((source, index) => (
              <li key={source.id}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  [{index + 1}] {source.title}
                </a>
                {source.snippet && <p className="muted text-sm">{source.snippet}</p>}
              </li>
            ))}
          </ol>
        )}
      </details>
    </main>
  );
}

function LessonRow({
  lesson,
  onOpen,
  onChange,
  onMove,
  onRemove,
}: {
  lesson: Lesson;
  onOpen: () => void;
  onChange: (lesson: Lesson) => void;
  onMove: (direction: number) => void;
  onRemove: () => void;
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"
      style={{ borderColor: 'var(--line)' }}
    >
      <input
        className="input max-w-md"
        value={lesson.title}
        onChange={(event) => onChange({ ...lesson, title: event.target.value })}
      />
      <span className="muted text-sm">{lesson.estimatedMinutes} min</span>
      <button className="btn btn-primary" onClick={onOpen}>
        Open
      </button>
      <button className="btn" onClick={() => onMove(-1)}>
        Up
      </button>
      <button className="btn" onClick={() => onMove(1)}>
        Down
      </button>
      <button className="btn" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}
