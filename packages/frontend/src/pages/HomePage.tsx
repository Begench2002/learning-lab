import { Signal } from '../components/Signal';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  lessonCount,
  workspaceProgressPercent,
  type Personalization,
  type Workspace,
} from '@learning-lab/shared';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { createLearningWorkspace } from '../lib/api';
import {
  getProgress,
  listWorkspaces,
  saveUploadedFile,
  saveWorkspace,
  seedSampleWorkspaces,
} from '../storage/db';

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
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    await seedSampleWorkspaces();
    const items = await listWorkspaces();
    setWorkspaces(items);
    const entries = await Promise.all(
      items.map(
        async (workspace) =>
          [workspace.id, workspaceProgressPercent(workspace, await getProgress(workspace.id))] as const,
      ),
    );
    setProgressMap(Object.fromEntries(entries));
  }

  useEffect(() => {
    void refresh();
  }, []);

  const canStart = useMemo(
    () => topic.trim().length > 0 || files.length > 0 || links.trim().length > 0,
    [topic, files, links],
  );

  async function start() {
    if (!canStart) return;
    if (!files.length && !links.trim() && !Object.values(personalization).some(Boolean) && /^(ucsd\s+)?cse\s*100$/i.test(topic.trim())) {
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
      const requestTopic = topic.trim() || documents[0]?.name || links.split('\n')[0] || 'Uploaded materials';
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
    <main className="mx-auto max-w-5xl px-5 pb-16">
      <section className="composer">
        <Signal />
        <h1>What do you want to learn?</h1>
        <p className="muted mt-3">Pick a topic or bring your own material. Learn at your own pace.</p>
        <textarea
          aria-label="Learning goal"
          className="textarea mt-5 min-h-28"
          placeholder="Teach me computer architecture from scratch"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Link className="btn no-underline" to="/cse100/bst">CSE 100 · Code a tree search →</Link>
          {EXAMPLES.map((example) => (
            <button key={example} className="btn" onClick={() => setTopic(example)}>
              {example}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost mt-4 px-0" onClick={() => setPersonalizationOpen((value) => !value)}>
          {personalizationOpen ? 'Hide optional personalization' : '＋ Add materials or personalize'}
        </button>
        {personalizationOpen && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
                  setPersonalization((current) => ({ ...current, learningObjectives: event.target.value }))
                }
              />
            </label>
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
          </div>
        )}
        <div className="mt-5 flex items-center gap-3">
          <button className="btn btn-primary" disabled={!canStart || busy} onClick={() => void start()}>
            {busy ? 'Preparing workspace…' : 'Start learning'}
          </button>
          {error && <span style={{ color: 'var(--warn)' }}>{error}</span>}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl">Your workspaces</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {workspaces.map((workspace, index) => (
            <Link
              key={workspace.id}
              to={`/workspace/${workspace.id}`}
              className="panel course-tile block p-5 no-underline"
              style={{ color: 'var(--ink)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <Signal variant={index} />
                <ProvenanceBadge provenance={workspace.provenance} />
                <span className="muted text-sm">{progressMap[workspace.id] ?? 0}% complete</span>
              </div>
              <h3 className="mt-3 text-2xl">{workspace.title}</h3>
              <p className="muted mt-2">{workspace.summary}</p>
              <div className="muted mt-4 flex flex-wrap gap-4 text-sm">
                <span>{lessonCount(workspace)} lessons</span>
                <span>Open roadmap →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
