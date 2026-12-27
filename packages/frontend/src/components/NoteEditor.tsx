import { useEffect, useRef, useState } from 'react';
import { Check, NotebookPen } from 'lucide-react';
import { getNote, saveNote } from '../storage/db';
import { Dialog } from './Dialog';

type Scope = { workspaceId: string; lessonId?: string };

// Mount a separate editor for each scope. Never write until its exact record
// has loaded. Keep the draft visible and retryable if the browser rejects a write.
export function NoteEditor({
  workspaceId,
  lessonId,
  label = 'Lesson notes',
  onSaved,
}: Scope & {
  label?: string;
  onSaved?: () => void;
}) {
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'saving' | 'saved' | 'readError' | 'writeError'
  >('loading');
  const [load, setLoad] = useState(0);
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    setStatus('loading');
    void getNote(workspaceId, lessonId)
      .then((note) => {
        if (!active) return;
        setBody(note?.body ?? '');
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('readError');
      });
    return () => {
      active = false;
    };
  }, [workspaceId, lessonId, load]);
  function persist(text: string) {
    const current = ++revision.current;
    setBody(text);
    setStatus('saving');
    void saveNote(workspaceId, text, lessonId)
      .then(() => {
        if (revision.current !== current) return;
        setStatus('saved');
        onSaved?.();
      })
      .catch(() => {
        if (revision.current === current) setStatus('writeError');
      });
  }

  if (status === 'loading') return <p className="muted">Opening note…</p>;
  if (status === 'readError')
    return (
      <p role="alert">
        Couldn’t load this note.{' '}
        <button className="text-link" onClick={() => setLoad((n) => n + 1)}>
          Try again
        </button>
      </p>
    );
  return (
    <div className="note-editor">
      <textarea
        className="textarea"
        aria-label={label}
        rows={5}
        value={body}
        placeholder="Write a question or explain an idea in your own words…"
        onChange={(e) => persist(e.target.value)}
      />
      {status === 'writeError' ? (
        <p role="alert">
          Your changes haven’t been saved. Keep this note open or copy your text.{' '}
          <button className="text-link" onClick={() => persist(body)}>
            Retry save
          </button>
        </p>
      ) : (
        <small aria-live="polite">
          {status === 'saving' ? (
            'Saving…'
          ) : status === 'saved' ? (
            <>
              <Check />
              Saved on this device
            </>
          ) : (
            'Notes are private to this browser.'
          )}
        </small>
      )}
    </div>
  );
}

export function NoteButton({ title, workspaceId, lessonId }: Scope & { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn note-button" onClick={() => setOpen(true)}>
        <NotebookPen />
        Notes
      </button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)} className="note-dialog">
          <NoteEditor
            key={JSON.stringify([workspaceId, lessonId])}
            workspaceId={workspaceId}
            lessonId={lessonId}
          />
          <div className="dialog-actions">
            <button className="btn" onClick={() => setOpen(false)}>
              Back to study
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
