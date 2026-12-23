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
    <main className="page">
      <section className="composer">
        <Signal />
        <p className="eyebrow">Start a workspace</p>
        <h1>What do you want to learn?</h1>
        <p className="muted">Pick a topic or bring your own material. Learn at your own pace.</p>
        <textarea
          aria-label="Learning goal"
          className="textarea goal"
          placeholder="Teach me computer architecture from scratch"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        />
        <div className="start-row">
          <button className="btn btn-primary" disabled={!canStart || busy} onClick={() => void start()}>
            {busy ? 'Preparing workspace…' : 'Start learning'}
          </button>
          {error && <span style={{ color: 'var(--warn)' }}>{error}</span>}
        </div>
        <p className="chip-label">Or try an example</p>
        <div className="topic-chips">
          <Link className="btn no-underline" to="/cse100/bst">
            CSE 100 · Code a tree search →
          </Link>
          {EXAMPLES.map((example) => (
            <button key={example} className="btn" onClick={() => setTopic(example)}>
              {example}
            </button>
          ))}
        </div>
        <button
          className="btn btn-ghost setup-toggle"
          aria-expanded={personalizationOpen}
          onClick={() => setPersonalizationOpen((value) => !value)}
        >
          {personalizationOpen ? 'Hide optional personalization' : '＋ Add materials or personalize'}
        </button>
        {personalizationOpen && (
          <div className="setup-grid">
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
              <label key={key} className="field">
                {label}
                <input
                  className="input"
                  placeholder={label}
                  value={personalization[key] ?? ''}
                  onChange={(event) =>
                    setPersonalization((current) => ({ ...current, [key]: event.target.value }))
                  }
                />
              </label>
            ))}
            <label className="field span-2">
              Learning objectives
              <textarea
                className="textarea min-h-20"
                value={personalization.learningObjectives ?? ''}
                onChange={(event) =>
                  setPersonalization((current) => ({ ...current, learningObjectives: event.target.value }))
                }
              />
            </label>
            <label className="field span-2">
              Website links, one per line
              <textarea
                className="textarea min-h-20"
                value={links}
                onChange={(event) => setLinks(event.target.value)}
              />
            </label>
            <label className="field span-2">
              Attach notes or course files
              <input
                className="mt-1 block"
                type="file"
                multiple
                onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
              />
            </label>
            <p className="setup-note span-2">
              Text and Markdown files are read into the workspace. PDFs, slides, and other files are stored
              on this device, but their text is not extracted.
            </p>
            {files.length > 0 && <p className="setup-note span-2">{files.map((file) => file.name).join(', ')}</p>}
          </div>
        )}
        <p className="home-note">
          If live research is unavailable, a new topic becomes a labeled demo workspace. Sample courses stay
          available either way.
        </p>
      </section>

      <section className="library">
        <div className="section-head">
          <div>
            <h2>Your workspaces</h2>
            <p className="muted">Progress, notes, and drawings stay in this browser.</p>
          </div>
        </div>
        <div className="course-grid">
          {workspaces.map((workspace, index) => (
            <Link key={workspace.id} to={`/workspace/${workspace.id}`} className="panel course-tile">
              <div className="course-cover">
                <Signal variant={index} />
              </div>
              <div className="course-body">
                <div className="course-meta">
                  <ProvenanceBadge provenance={workspace.provenance} />
                  <span className="muted text-sm">{progressMap[workspace.id] ?? 0}% complete</span>
                </div>
                <h3>{workspace.title}</h3>
                <p className="muted">{workspace.summary}</p>
                <div className="course-foot">
                  <span>{lessonCount(workspace)} lessons</span>
                  <span>Open roadmap →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel study-path">
        <div>
          <p className="eyebrow">Independent study</p>
          <h2>CSE 100 labs</h2>
          <p className="muted">
            Guided search, linked-list, and tree challenges, plus a C++ studio for binary search tree lookup.
            These activities are original practice, not an official course offering.
          </p>
        </div>
        <div className="study-actions">
          <Link className="btn btn-primary no-underline" to="/cse100/search">
            Open the labs
          </Link>
          <Link className="btn no-underline" to="/cse100/bst">
            Open the C++ studio
          </Link>
        </div>
      </section>
    </main>
  );
}
