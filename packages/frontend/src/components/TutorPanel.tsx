import { Lightbulb, ListChecks, MessagesSquare } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Lesson, TutorMessage, Workspace } from '@learning-lab/shared';
import { SourceLink } from './CourseLayout';
import { StudyPanel } from './StudyPanel';
import { askTutor } from '../lib/api';
import { lessonPlainText } from '../lib/lesson-text';
import { getTutorThread, saveTutorThread } from '../storage/db';

export function TutorPanel({
  workspace,
  lesson,
  selectedText,
  learnerActivity,
  collapsed,
  onClose,
  focusOnOpen,
  onClearSelection,
  onPractice,
}: {
  workspace: Workspace;
  lesson: Lesson;
  selectedText: string;
  learnerActivity: string;
  collapsed: boolean;
  onClose: () => void;
  focusOnOpen: boolean;
  onClearSelection: () => void;
  onPractice?: (action: 'hint' | 'check') => string | undefined;
}) {
  const [thread, setThread] = useState<'loading' | 'ready' | 'readError' | 'writeError'>('loading');
  const [reload, setReload] = useState(0);
  const history = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'live' | 'offline'>();
  const paused = busy || thread !== 'ready';

  useEffect(() => {
    let active = true;
    setThread('loading');
    getTutorThread(workspace.id, lesson.id)
      .then((thread) => {
        if (!active) return;
        const saved = thread?.messages ?? [];
        setMessages(saved);
        setMode(saved.at(-1)?.mode);
        setThread('ready');
      })
      .catch(() => {
        if (active) setThread('readError');
      });
    return () => {
      active = false;
    };
  }, [workspace.id, lesson.id, reload]);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, collapsed]);

  async function persist(stored: TutorMessage[]) {
    setBusy(true);
    try {
      await saveTutorThread({
        id: `${workspace.id}:${lesson.id}`,
        workspaceId: workspace.id,
        lessonId: lesson.id,
        messages: stored,
        updatedAt: new Date().toISOString(),
      });
      setThread('ready');
    } catch {
      setThread('writeError');
    } finally {
      setBusy(false);
    }
  }

  async function send(message: string, action: 'ask' | 'hint' | 'explain' | 'check' = 'ask') {
    if (paused || !message.trim()) return;
    setBusy(true);
    const userMessage: TutorMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
      mode: mode ?? 'offline',
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    if (action === 'ask') setDraft('');
    try {
      const local = action === 'hint' || action === 'check' ? onPractice?.(action) : undefined;
      const response = local
        ? { mode: 'offline' as const, reply: local, citations: [] }
        : action === 'check' && !learnerActivity
          ? {
              mode: 'offline' as const,
              reply: 'Try an exercise first or send your answer in the question box.',
              citations: [],
            }
          : await askTutor({
              workspaceId: workspace.id,
              lessonId: lesson.id,
              message,
              selectedText: action === 'explain' ? selectedText : undefined,
              action,
              lessonTitle: lesson.title,
              lessonText: lessonPlainText(lesson, workspace),
              sources: workspace.sources,
              learnerActivity,
              history: nextMessages
                .filter((item) => item.role === 'user' || item.role === 'assistant')
                .map((item) => ({
                  role: item.role as 'user' | 'assistant',
                  content: item.content,
                })),
            });
      setMode(response.mode);
      const assistant: TutorMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: response.reply,
        createdAt: new Date().toISOString(),
        citations: response.citations,
        mode: response.mode,
      };
      const stored = [...nextMessages, assistant];
      setMessages(stored);
      await persist(stored);
    } catch (error) {
      if (action === 'ask') setDraft((current) => current || message);
      const assistant: TutorMessage = {
        id: `msg_${Date.now()}_err`,
        role: 'assistant',
        content: error instanceof Error ? error.message : 'The tutor could not answer.',
        createdAt: new Date().toISOString(),
        mode: 'offline',
      };
      setMessages((current) => [...current, assistant]);
    } finally {
      setBusy(false);
    }
  }

  if (collapsed) return null;

  return (
    <StudyPanel title="Tutor" onClose={onClose} focusOnOpen={focusOnOpen}>
      {thread === 'readError' && (
        <p role="alert">
          Previous questions couldn’t be loaded.{' '}
          <button className="text-link" onClick={() => setReload((x) => x + 1)}>
            Try again
          </button>
        </p>
      )}
      <div className="tutor-topic">
        <MessagesSquare />
        <div>
          <strong>{lesson.title}</strong>
          <p className="muted text-sm">
            {mode === 'live'
              ? 'Last reply from AI'
              : mode === 'offline'
                ? 'Last reply from this lesson'
                : 'Based on this lesson'}
          </p>
        </div>
      </div>
      {!selectedText && !messages.length && (
        <p className="tutor-help">
          Try an exercise, ask for a hint or select part of the lesson to discuss it here.
        </p>
      )}
      {selectedText && (
        <div className="mt-3 rounded-lg p-3 text-sm" style={{ background: 'var(--accent-soft)' }}>
          <blockquote className="max-h-28 overflow-auto">{selectedText}</blockquote>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              className="btn"
              disabled={paused}
              onClick={() => void send(`Explain this: ${selectedText}`, 'explain')}
            >
              Send excerpt
            </button>
            <button className="btn" aria-label="Remove excerpt" onClick={onClearSelection}>
              Remove
            </button>
          </div>
        </div>
      )}
      <div
        ref={history}
        className="tutor-history mt-3 space-y-3"
        role="log"
        aria-label="Tutor conversation"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className="tutor-message rounded-2xl p-3 text-sm whitespace-pre-wrap"
            style={{
              background: message.role === 'user' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            }}
          >
            {message.content}
            {message.role === 'assistant' &&
              workspace.sources
                .filter((source) => message.citations?.some((c) => c.sourceId === source.id))
                .map((source) => (
                  <SourceLink key={source.id} url={source.url}>
                    {source.title}
                  </SourceLink>
                ))}
          </div>
        ))}
      </div>
      {thread === 'writeError' && (
        <p role="alert">
          This conversation hasn’t been saved. Keep this lesson open and{' '}
          <button className="text-link" disabled={busy} onClick={() => void persist(messages)}>
            Retry save
          </button>
        </p>
      )}
      <div className="tutor-actions">
        <button
          disabled={paused}
          className="btn"
          onClick={() => void send('Give me a hint for this lesson.', 'hint')}
        >
          <Lightbulb />
          Hint
        </button>
        <button
          disabled={paused}
          className="btn"
          onClick={() => void send('Check my current exercise.', 'check')}
        >
          <ListChecks />
          Check answer
        </button>
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <input
          className="input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Ask about this lesson"
          placeholder="Ask a question"
        />
        <button className="btn btn-primary" disabled={paused || !draft.trim()}>
          {busy ? 'Sending…' : 'Send'}
        </button>
      </form>
      <p className="tutor-disclosure">
        The tutor may send your question, lesson, sources, recent chat and exercise state to AI.
        Notes and sketches stay here.
      </p>
    </StudyPanel>
  );
}
