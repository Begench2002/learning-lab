import { learningPath } from '../lib/learningPath';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  chapterProgressPercent,
  createId,
  type Personalization,
  type Chapter,
  type Lesson,
  type Workspace,
} from '@learning-lab/shared';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { getProgress, getWorkspace, saveWorkspace, seedSampleWorkspaces } from '../storage/db';

import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleGauge,
  Clock,
  GraduationCap,
  Layers3,
  PencilLine,
  Settings2,
  Target,
} from 'lucide-react';
import { CourseBanner } from '../components/CourseLayout';
import { CourseMaterials } from '../components/CourseMaterials';
import { ClassDetails } from '../components/ClassDetails';
import { Dialog } from '../components/Dialog';
import { activities, lessonUrl as toLesson } from '../lib/catalog';

function EditCourse({
  workspace,
  close,
  save,
}: {
  workspace: Workspace;
  close: () => void;
  save: (next: Workspace) => void;
}) {
  const [details, setDetails] = useState<Personalization>(workspace.personalization ?? {});
  const [title, setTitle] = useState(workspace.title);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function commit() {
    if (saving || !title.trim()) return;
    const next = { ...workspace, title: title.trim(), personalization: details };
    setSaving(true);
    try {
      await saveWorkspace(next);
      save(next);
      close();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }
  return (
    <Dialog
      title="Edit course details"
      onClose={() => {
        if (!saving) close();
      }}
    >
      <p className="dialog-info">
        These details help you organize and find this course. Editing them keeps your lessons and
        saved work.
      </p>
      <fieldset disabled={saving}>
        <label className="mb-4">
          Course title
          <input
            className="input"
            data-focus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <ClassDetails value={details} onChange={setDetails} />
      </fieldset>
      {failed && (
        <p role="alert">Couldn’t save the course details. Check browser storage, then try again.</p>
      )}
      <div className="dialog-actions">
        <button className="text-link" disabled={saving} onClick={close}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          disabled={!title.trim() || saving}
          onClick={() => void commit()}
        >
          {saving ? 'Saving…' : 'Save details'}
        </button>
      </div>
    </Dialog>
  );
}

export function RoadmapPage() {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [rows, setRows] = useState<Awaited<ReturnType<typeof getProgress>>>([]);
  const [editing, setEditing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setEditing(false);
    setDetailsOpen(false);
    setLoadFailed(false);
    setSaveFailed(false);
    void seedSampleWorkspaces()
      .then(async () => {
        const [item, progress] = await Promise.all([
          getWorkspace(workspaceId),
          getProgress(workspaceId),
        ]);
        if (!active) return;
        setWorkspace(item ?? null);
        setRows(progress);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, retry]);

  async function persist(next: Workspace) {
    setWorkspace(next);
    try {
      await saveWorkspace(next);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }

  if (loadFailed)
    return (
      <main className="page-width directory">
        <p role="alert">
          Couldn’t load your course.{' '}
          <button className="text-link" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </button>
        </p>
      </main>
    );
  if (!loaded) return <main className="p-8">Loading roadmap…</main>;
  if (!workspace) {
    return (
      <main className="page-width directory">
        <h1>Course unavailable</h1>
        <p>This course isn’t saved in this browser.</p>
        <Link to="/" className="text-link">
          Return to library
        </Link>
      </main>
    );
  }

  const path = learningPath(workspace, rows);
  const { lessons, done, remaining, progress } = path;
  const practice = activities(path);
  const p = workspace.personalization;
  const school = [p?.university, p?.courseName].filter(Boolean).join(' · ');
  const details = [p?.professor, p?.academicTerm].filter(Boolean).join(' · ');
  const nextLesson = remaining[0] ?? lessons[0];
  const minutes = remaining.reduce((total, lesson) => total + lesson.estimatedMinutes, 0);
  const lessonUrl = (id: string) => toLesson(workspaceId, id);

  function updateChapter(chapterId: string, updater: (chapter: Chapter) => Chapter) {
    void persist({
      ...workspace!,
      chapters: workspace!.chapters.map((chapter) =>
        chapter.id === chapterId ? updater(chapter) : chapter,
      ),
    });
  }

  return (
    <main className="page-width course-home">
      <CourseBanner
        id={workspace.id}
        title={workspace.title}
        category={
          <>
            {school && (
              <span className="school">
                <GraduationCap />
                {school}
              </span>
            )}
            <ProvenanceBadge provenance={workspace.provenance} />
          </>
        }
        context={
          <>
            {details && <span>{details}</span>}
            <span>
              <BookOpen />
              {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
            </span>
            {!!minutes && (
              <span>
                <Clock />
                {minutes} min remaining
              </span>
            )}
          </>
        }
        next={
          nextLesson
            ? {
                label: !remaining.length
                  ? 'Review lessons'
                  : done.size
                    ? 'Continue learning'
                    : 'Start learning',
                url: lessonUrl(nextLesson.id),
              }
            : undefined
        }
        actions={
          <button className="btn" onClick={() => setDetailsOpen(true)}>
            <Settings2 />
            Edit details
          </button>
        }
      />
      {detailsOpen && (
        <EditCourse
          workspace={workspace}
          close={() => setDetailsOpen(false)}
          save={(next) => {
            setWorkspace(next);
            setSaveFailed(false);
          }}
        />
      )}
      {saveFailed && (
        <p role="alert">
          Couldn’t save your changes.{' '}
          <button className="text-link" onClick={() => void persist(workspace)}>
            Retry save
          </button>
        </p>
      )}
      {workspace.evidenceFlags.map((flag, i) => (
        <div key={i} className="evidence-warning">
          <strong>
            {flag.kind === 'conflict' ? 'Conflicting evidence' : 'Insufficient evidence'}
          </strong>{' '}
          {flag.detail}
        </div>
      ))}

      <div className={editing ? 'edit-layout' : 'course-layout'}>
        <section className="course-sequence">
          <div className="sequence-head">
            <h2>Learning path</h2>
            <button className="btn" aria-pressed={editing} onClick={() => setEditing(!editing)}>
              <PencilLine />
              {editing ? 'Done editing' : 'Edit roadmap'}
            </button>
          </div>
          <p className="sequence-info">{workspace.summary}</p>
          {!editing ? (
            <>
              {!lessons.length && <p>Use Edit roadmap to add your first lesson.</p>}
              {workspace.chapters.map((chapter, i) => (
                <details
                  className="panel path-group chapter"
                  key={chapter.id}
                  open={chapter.lessons.some((l) => l.id === nextLesson?.id)}
                >
                  <summary>
                    <span className="group-heading">
                      <strong>
                        {i + 1}. {chapter.title}
                      </strong>
                      <span>
                        {chapterProgressPercent(chapter, workspace.id, rows)}% <ChevronDown />
                      </span>
                    </span>
                  </summary>
                  <div className="chapter-notes">
                    <p>{chapter.summary}</p>
                    {!!chapter.prerequisites.length && (
                      <p>Before you start, review {chapter.prerequisites.join(', ')}.</p>
                    )}
                    {!!chapter.objectives.length && (
                      <details>
                        <summary>Chapter objectives</summary>
                        <ul className="list-disc pl-5">
                          {chapter.objectives.map((o, index) => (
                            <li key={index}>{o}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                  {chapter.lessons.map((lesson, index) => (
                    <Link
                      key={lesson.id}
                      className="path-row"
                      to={lessonUrl(lesson.id)}
                      aria-current={lesson.id === remaining[0]?.id ? 'step' : undefined}
                    >
                      <span className="row-index">
                        {done.has(lesson.id) ? <CheckCircle2 aria-label="Completed" /> : index + 1}
                      </span>
                      <span>
                        <strong>{lesson.title}</strong>
                        <small>{lesson.summary}</small>
                      </span>
                      <span className="path-label">{lesson.estimatedMinutes} min</span>
                      <ChevronRight />
                    </Link>
                  ))}
                </details>
              ))}
            </>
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
                        aria-label={`Chapter ${chapterIndex + 1} title`}
                        className="input max-w-xl"
                        value={chapter.title}
                        onChange={(event) =>
                          updateChapter(chapter.id, (current) => ({
                            ...current,
                            title: event.target.value,
                          }))
                        }
                      />
                      <span className="muted text-sm">
                        {chapterProgressPercent(chapter, workspace.id, rows)}% ·{' '}
                        {chapter.estimatedMinutes} min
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
                      <p className="muted text-sm">
                        Prerequisites: {chapter.prerequisites.join(', ')}
                      </p>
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
                              lessons: current.lessons.map((item) =>
                                item.id === lesson.id ? next : item,
                              ),
                            }))
                          }
                          onMove={(direction) => {
                            const lessons = [...chapter.lessons];
                            const target = lessonIndex + direction;
                            if (target < 0 || target >= lessons.length) return;
                            [lessons[lessonIndex], lessons[target]] = [
                              lessons[target],
                              lessons[lessonIndex],
                            ];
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
        </section>
        {!editing && (
          <aside className="course-aside">
            <section className="panel progress-panel">
              <h2>
                <CircleGauge />
                Your progress
              </h2>
              <div>
                <strong>{progress}% complete</strong>
                <span>
                  {done.size} of {lessons.length} lessons
                </span>
              </div>
              <progress aria-label="Course progress" value={progress} max={100} />
              {nextLesson && (
                <p>
                  {remaining.length ? 'Up next' : 'Review'} ·{' '}
                  <Link to={lessonUrl(nextLesson.id)}>{nextLesson.title}</Link>
                </p>
              )}
              {!!practice.length && (
                <Link
                  className="text-link"
                  to={'/practice?course=' + encodeURIComponent(workspace.id)}
                >
                  <Layers3 />
                  Practice activities ({practice.length})
                </Link>
              )}
            </section>
            {(p?.learningObjectives || p?.knowledgeLevel || p?.studyTime) && (
              <section className="panel">
                <h2>
                  <Target />
                  Study goals
                </h2>
                {p.learningObjectives && <p>{p.learningObjectives}</p>}
                {p.knowledgeLevel && (
                  <p>
                    <strong>Starting point</strong> · {p.knowledgeLevel}
                  </p>
                )}
                {p.studyTime && (
                  <p>
                    <strong>Study time</strong> · {p.studyTime}
                  </p>
                )}
              </section>
            )}
            <div className="panel">
              <CourseMaterials workspace={workspace} />
            </div>
          </aside>
        )}
      </div>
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
        aria-label="Lesson title"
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
