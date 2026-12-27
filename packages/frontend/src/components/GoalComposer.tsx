import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, GraduationCap, Paperclip, X } from 'lucide-react';
import {
  createDemoWorkspace,
  type LearnRequest,
  type Personalization,
  type Workspace,
} from '@learning-lab/shared';
import { createLearningWorkspace } from '../lib/api';
import { workspaceUrl } from '../lib/catalog';
import { courseMatch } from '../lib/courseMatch';
import { saveCreatedWorkspace } from '../storage/db';
import { ClassDetails } from './ClassDetails';
import { Dialog } from './Dialog';
import book from '../art/study.svg';

type DocumentPreview = NonNullable<LearnRequest['documents']>[number];

function suggestTopic(documents: DocumentPreview[]) {
  for (const file of documents) {
    const heading = file.textExcerpt
      ?.trim()
      .split(/\r?\n/, 1)[0]
      .replace(/^#+\s*/, '')
      .trim();
    if (heading && heading.length <= 90 && !/^https?:/i.test(heading)) return heading;
  }
  return '';
}

export function GoalComposer({ returning = false }: { returning?: boolean }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const goal = useRef<HTMLInputElement>(null);
  const [topic, setTopic] = useState('');
  const [open, setOpen] = useState<'class' | 'materials' | 'review' | null>(null);
  const [personalization, setPersonalization] = useState<Personalization>({});
  const [links, setLinks] = useState('');
  // Review edits stay with the File object, even if another attachment is removed.
  const excerptEdits = useRef(new WeakMap<File, string>());
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<LearnRequest>();
  const [unsaved, setUnsaved] = useState<Workspace>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urls = links
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const materials = files.length + urls.length;
  const course = personalization.courseName?.trim();
  const canStart = !!(topic.trim() || course || materials);
  const details = Object.values(personalization).some((v) => v?.trim());
  const close = () => setOpen(null);
  useEffect(() => {
    if (params.has('new')) goal.current?.focus();
  }, [params]);

  async function store(workspace: Workspace) {
    setBusy(true);
    try {
      await saveCreatedWorkspace(workspace, files);
      navigate(workspaceUrl(workspace.id));
    } catch {
      setUnsaved(workspace);
      setError(
        'Your course is ready, but this browser couldn’t save it. Check available storage and retry without resending your request.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function create(request: LearnRequest, localOnly = false) {
    if (!request.topic.trim() || busy) return;
    setBusy(true);
    setError('');
    close();
    try {
      const plan = { ...request, topic: request.topic.trim() };
      const workspace = localOnly
        ? createDemoWorkspace(
            plan,
            [],
            ['You chose a local outline. No request was sent to create this plan.'],
          )
        : await createLearningWorkspace(plan);
      await store(workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not start your workspace. Please try again.',
      );
      setBusy(false);
    }
  }

  async function start() {
    if (!canStart || busy || unsaved) return;
    setError('');
    const match = !materials && courseMatch(topic, personalization);
    if (match) {
      navigate(match);
      return;
    }
    if (
      urls.some((url) => {
        try {
          return !['https:', 'http:'].includes(new URL(url).protocol);
        } catch {
          return true;
        }
      })
    ) {
      setError('Use one complete http or https link per line in Materials.');
      return;
    }
    setBusy(true);
    try {
      const documents = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          textExcerpt:
            file.type.startsWith('text/') || /\.(md|txt|markdown)$/i.test(file.name)
              ? (excerptEdits.current.get(file) ?? (await file.text()))
              : undefined,
        })),
      );
      const request = {
        topic: topic.trim() || course || suggestTopic(documents),
        personalization,
        links: urls,
        documents,
      };
      if (materials || details) {
        setPreview(request);
        setOpen('review');
      } else await create(request);
    } catch {
      setError('Could not read a file. Try another copy or start with a topic.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="welcome">
      <div className="welcome-copy">
        {returning ? <h2>Start a new topic</h2> : <h1>What would you like to learn?</h1>}
        <form
          className="goal-field"
          onSubmit={(e) => {
            e.preventDefault();
            void start();
          }}
        >
          <input
            aria-label="Learning goal"
            type="text"
            placeholder={
              course ||
              (returning ? 'Topic or course code…' : 'Enter a topic, question or course code…')
            }
            ref={goal}
            value={topic}
            disabled={busy || !!unsaved}
            onChange={(e) => setTopic(e.target.value)}
          />
          <button className="btn btn-primary" disabled={!canStart || busy || !!unsaved}>
            {busy ? 'Preparing…' : 'Start learning'} <ArrowRight />
          </button>
        </form>
        <div className="goal-options">
          <button onClick={() => setOpen('materials')} disabled={busy || !!unsaved}>
            <Paperclip />
            {materials ? `Materials (${materials})` : 'Add materials'}
          </button>
          <button onClick={() => setOpen('class')} disabled={busy || !!unsaved}>
            <GraduationCap />
            {details ? course || 'Edit details' : 'Course details'}
          </button>
        </div>
        {busy && <p role="status">Preparing your workspace…</p>}
        {error && <p role="alert">{error}</p>}
        {unsaved && (
          <div className="goal-options">
            <button disabled={busy} onClick={() => void store(unsaved)}>
              Retry save
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setUnsaved(undefined);
                setError('');
              }}
            >
              Discard unsaved course
            </button>
          </div>
        )}
      </div>
      {!returning && <img className="welcome-art" src={book} alt="" />}
      {open === 'class' && (
        <Dialog title="Course details" onClose={close}>
          <p className="dialog-info">
            Add the details that matter to you. All fields are optional.
          </p>
          <ClassDetails value={personalization} onChange={setPersonalization} />
          <div className="dialog-actions">
            <button className="text-link" onClick={() => setPersonalization({})}>
              Clear details
            </button>
            <button className="btn btn-primary" onClick={close}>
              Done
            </button>
          </div>
        </Dialog>
      )}
      {open === 'materials' && (
        <Dialog title="Add materials" onClose={close}>
          <p className="dialog-info">
            Bring your own syllabus, notes or references. You can review what gets sent before
            starting.
          </p>
          <label>
            Website links, one per line
            <textarea
              className="textarea"
              data-focus
              placeholder="https://…"
              rows={3}
              value={links}
              onChange={(e) => setLinks(e.target.value)}
            />
          </label>
          <label className="file-field">
            <Paperclip /> Choose files
            <input
              type="file"
              multiple
              onChange={(e) => {
                setFiles([...files, ...Array.from(e.target.files ?? [])]);
                e.target.value = '';
              }}
            />
          </label>
          <p className="muted text-sm">
            Text and Markdown files can include their contents. For PDFs and slides only the name
            and file type are shared. Originals stay on this device.
          </p>
          {files.map((file, i) => (
            <div key={i} className="attachment">
              {file.name}
              <button
                className="icon-button"
                aria-label={'Remove ' + file.name}
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
              >
                <X />
              </button>
            </div>
          ))}
          <div className="dialog-actions">
            <button className="btn btn-primary" onClick={close}>
              Done
            </button>
          </div>
        </Dialog>
      )}
      {open === 'review' && preview && (
        <Dialog title="Review your request" onClose={close}>
          <p className="dialog-info">
            Create an outline on this device, or send the details below for AI help where available.
            Web searches may use your topic, course, university and learning objectives.
          </p>
          <label>
            Topic for your plan
            <input
              className="input"
              value={preview.topic}
              placeholder="What are you studying?"
              onChange={(e) => {
                setTopic(e.target.value);
                setPreview({ ...preview, topic: e.target.value });
              }}
            />
          </label>
          {!preview.topic.trim() && (
            <p className="muted text-sm">
              Add a topic to continue. PDFs, slides and website links aren’t read by this browser.
            </p>
          )}
          <p className="muted">
            {[
              personalization.university,
              personalization.courseName,
              personalization.professor,
              personalization.academicTerm,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p>
            {[
              personalization.knowledgeLevel,
              personalization.studyTime,
              personalization.learningObjectives,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {urls.map((url, i) => (
            <p key={i}>{url}</p>
          ))}
          {preview.documents?.map((file, i) => (
            <div key={i} className="preview-file">
              <strong>{file.name}</strong> · {file.mimeType}
              {file.textExcerpt === undefined ? (
                <p className="muted text-sm">Only the file name and type are included.</p>
              ) : (
                <label>
                  Text to include
                  <textarea
                    className="textarea"
                    aria-label="Text to include"
                    rows={4}
                    value={file.textExcerpt}
                    onChange={(e) => {
                      excerptEdits.current.set(files[i], e.target.value);
                      setPreview({
                        ...preview,
                        documents: preview.documents?.map((doc, j) =>
                          i === j ? { ...doc, textExcerpt: e.target.value } : doc,
                        ),
                      });
                    }}
                  />
                </label>
              )}
            </div>
          ))}
          <p className="muted text-sm">
            Only send information you have permission to share. Original files stay on this device.
          </p>
          <div className="dialog-actions plan-actions">
            <button className="text-link" onClick={close}>
              Go back
            </button>
            <button
              className="btn"
              disabled={!preview.topic.trim() || busy}
              onClick={() => void create(preview, true)}
            >
              Create local outline
            </button>
            <button
              className="btn btn-primary"
              disabled={!preview.topic.trim() || busy}
              onClick={() => void create(preview)}
            >
              Send and start
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
