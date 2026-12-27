import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  computerArchitectureWorkspace,
  sanskritWorkspace,
  type Personalization,
} from '@learning-lab/shared';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { Arrow, LessonArt, Sunrise } from '../components/Signal';
import { readBst } from '../cse100/bst/storage';
import { createLearningWorkspace } from '../lib/api';
import { learningPath, resumePath } from '../lib/learningPath';
import {
  listProgress,
  listWorkspaces,
  saveUploadedFile,
  saveWorkspace,
  seedSampleWorkspaces,
} from '../storage/db';

const SAMPLES = [
  {
    subject: 'bits',
    title: 'Computer architecture',
    description: 'Build a number from bits',
    workspaceId: computerArchitectureWorkspace.id,
    lessonId: 'ca-l1',
  },
  {
    subject: 'vowels',
    title: 'Sanskrit',
    description: 'Meet the first two vowels',
    workspaceId: sanskritWorkspace.id,
    lessonId: 'sa-l1',
  },
] as const;

const EXAMPLES = [
  'Teach me computer architecture from scratch',
  'I want to learn Sanskrit',
  'Help me understand machine learning',
  'Teach me how the human heart works',
];

export function HomePage() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [personalizationOpen, setPersonalizationOpen] = useState(false);
  const [personalization, setPersonalization] = useState<Personalization>({});
  const [links, setLinks] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [paths, setPaths] = useState<ReturnType<typeof learningPath>[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hasDraft] = useState(() => Boolean(readBst('expression')?.trim()));

  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    async function refresh() {
      await seedSampleWorkspaces();
      const [items, progress] = await Promise.all([listWorkspaces(), listProgress()]);
      if (active) setPaths(items.map((item) => learningPath(item, progress)));
    }
    void refresh().catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => {
      active = false;
    };
  }, [reload]);

  const resume = paths && resumePath(paths);
  const next = resume?.remaining[0];
  const canStart = topic.trim().length > 0 || files.length > 0 || links.trim().length > 0;

  async function start() {
    if (!canStart || busy) return;
    if (
      !files.length &&
      !links.trim() &&
      !Object.values(personalization).some(Boolean) &&
      /^(ucsd\s+)?cse\s*100$/i.test(topic.trim())
    ) {
      navigate('/cse100/bst');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const documents = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          textExcerpt:
            file.type.startsWith('text/') || file.name.endsWith('.md') ? await file.text() : undefined,
        })),
      );
      const requestTopic =
        topic.trim() || documents[0]?.name || links.trim().split('\n')[0] || 'Uploaded materials';
      const workspace = await createLearningWorkspace({
        topic: requestTopic,
        personalization,
        links: links
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        documents,
      });
      await saveWorkspace(workspace);
      for (const file of files) {
        await saveUploadedFile(workspace.id, file);
      }
      navigate(`/workspace/${workspace.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start a workspace');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="library">
      {resume ? (
        <Link
          className="return-link"
          to={
            next
              ? `/workspace/${resume.workspace.id}/lesson/${next.id}`
              : `/workspace/${resume.workspace.id}`
          }
        >
          <span className="small-label">{next ? 'Next lesson' : 'Course complete'}</span>
          <strong>{next?.title ?? resume.workspace.title}</strong>
          <span>
            {next ? 'Open lesson' : 'Review lessons'} <Arrow />
          </span>
        </Link>
      ) : (
        paths &&
        hasDraft && (
          <Link className="return-link" to="/cse100/bst">
            <span className="small-label">Saved draft</span>
            <strong>CSE 100 · C++</strong>
            <span>
              Open tree search <Arrow />
            </span>
          </Link>
        )
      )}
      <div className="library-intro">
        <section className="composer">
          <div className="study-label small-label">
            <Sunrise />
            Independent study
          </div>
          <h1>
            What would you
            <br /> like to <em>learn?</em>
          </h1>
          <div className="goal-box">
            <textarea
              aria-label="Learning goal"
              placeholder="A topic, a question, or a goal…"
              value={topic}
              disabled={busy}
              onChange={(event) => setTopic(event.target.value)}
            />
            <div className="goal-actions">
              <button
                className="btn btn-primary"
                disabled={!canStart || busy}
                onClick={() => void start()}
              >
                {busy ? 'Preparing…' : 'Start learning'} <Arrow />
              </button>
              <button
                className="add-materials"
                aria-controls="materials"
                aria-expanded={personalizationOpen}
                onClick={() => setPersonalizationOpen((value) => !value)}
              >
                <svg
                  className="arrow"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M20 11 11 20a6 6 0 0 1-8-9l10-9a4 4 0 0 1 6 6L9 17a2 2 0 0 1-3-3l9-8" />
                </svg>
                {personalizationOpen
                  ? 'Hide options'
                  : files.length || links.trim()
                    ? 'Edit materials'
                    : 'Add materials'}
              </button>
            </div>
          </div>
          {busy && (
            <p role="status" className="muted mt-2">
              Preparing your workspace…
            </p>
          )}
          {error && (
            <p role="alert" className="mt-2" style={{ color: 'var(--warn)' }}>
              {error}
            </p>
          )}
          <fieldset id="materials" disabled={busy} hidden={!personalizationOpen} className="materials">
            <legend>Materials and preferences</legend>
            <label className="text-sm sm:col-span-2">
              Website links, one per line
              <textarea
                className="textarea mt-1 min-h-20"
                value={links}
                onChange={(event) => setLinks(event.target.value)}
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Attach PDFs, slides, syllabuses, homework, textbooks, or notes
              <input
                className="mt-2 block"
                type="file"
                multiple
                onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
              />
            </label>
            {files.length > 0 && (
              <p className="muted text-sm sm:col-span-2">{files.map((file) => file.name).join(', ')}</p>
            )}
            <p className="sm:col-span-2">Personalize your workspace (optional)</p>
            {(
              [
                ['university', 'University'],
                ['courseName', 'Course name'],
                ['professor', 'Professor'],
                ['academicTerm', 'Academic term'],
                ['knowledgeLevel', 'Current knowledge level'],
                ['studyTime', 'Available study time'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="text-sm">
                {label}
                <input
                  className="input mt-1"
                  placeholder={label}
                  value={personalization[key] ?? ''}
                  onChange={(event) =>
                    setPersonalization((current) => ({ ...current, [key]: event.target.value }))
                  }
                />
              </label>
            ))}
            <label className="text-sm sm:col-span-2">
              Learning objectives
              <textarea
                className="textarea mt-1 min-h-20"
                value={personalization.learningObjectives ?? ''}
                onChange={(event) =>
                  setPersonalization((current) => ({
                    ...current,
                    learningObjectives: event.target.value,
                  }))
                }
              />
            </label>
            <details className="sm:col-span-2">
              <summary>Try an example goal</summary>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  className="btn mt-2 block text-left"
                  onClick={() => setTopic(example)}
                >
                  {example}
                </button>
              ))}
            </details>
          </fieldset>
        </section>

        <section className="lesson-index" aria-labelledby="open-lesson">
          <h2 id="open-lesson">Open a lesson</h2>
          {paths &&
            SAMPLES.map(({ subject, title, description, workspaceId, lessonId }, index) => {
              const path = paths.find(({ workspace }) => workspace.id === workspaceId);
              const available = path?.lessons.some((lesson) => lesson.id === lessonId);
              const roadmap = `/workspace/${workspaceId}`;
              return (
                <Link
                  className="lesson-choice"
                  key={subject}
                  to={available ? `${roadmap}/lesson/${lessonId}` : roadmap}
                >
                  <span className="small-label" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <span className="lesson-art" aria-hidden="true">
                    <LessonArt subject={subject} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    {available ? description : 'Open edited roadmap'}
                  </span>
                  <Arrow />
                </Link>
              );
            })}
          {!paths && !loadFailed && <p className="muted py-4">Opening your library…</p>}
          {loadFailed && (
            <div role="alert" className="py-4">
              <p>Couldn’t read saved lessons. Check that this browser allows local storage.</p>
              <button className="btn mt-2" onClick={() => setReload((value) => value + 1)}>
                Try again
              </button>
            </div>
          )}
          <Link className="lesson-choice" to="/cse100/bst">
            <span className="small-label" aria-hidden="true">
              03
            </span>
            <span className="lesson-art" aria-hidden="true">
              <LessonArt subject="tree" />
            </span>
            <span>
              <strong>CSE 100</strong>Debug a tree search in C++
            </span>
            <Arrow />
          </Link>
          <Link className="lesson-choice" to="/cse100/practice">
            <span className="small-label" aria-hidden="true">
              04
            </span>
            <span className="lesson-art" aria-hidden="true">
              <svg viewBox="0 0 100 84" fill="var(--bg)" stroke="currentColor" strokeWidth="2">
                <path d="M13 42 50 13 87 42 50 71ZM50 13V71" fill="none" />
                <path
                  d="M13 42 50 71 50 13 87 42"
                  fill="none"
                  stroke="var(--sun)"
                  strokeWidth="3"
                />
                <circle cx="13" cy="42" r="10" fill="currentColor" />
                <circle cx="50" cy="13" r="9" />
                <circle cx="50" cy="71" r="9" />
                <circle cx="87" cy="42" r="10" />
              </svg>
            </span>
            <span>
              <strong>CSE 100 practice</strong>Trace trees, hash tables and shortest paths
            </span>
            <Arrow />
          </Link>
        </section>
      </div>

      {paths && (
        <section className="workspace-list" aria-labelledby="workspaces">
          <h2 id="workspaces">Your workspaces</h2>
          {paths.map(({ workspace, lessons, progress }) => (
            <Link key={workspace.id} to={`/workspace/${workspace.id}`} className="workspace-entry">
              <div>
                <h3>{workspace.title}</h3>
                <div className="workspace-meta">
                  <ProvenanceBadge provenance={workspace.provenance} />
                  {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'} · {progress}% complete
                </div>
              </div>
              <span>
                Open roadmap <Arrow />
              </span>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
