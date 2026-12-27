import { useEffect, useRef, useState } from 'react';
import type { Lesson, TutorMessage, Workspace } from '@learning-lab/shared';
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
  const history = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'live' | 'offline'>('offline');

  useEffect(() => {
    getTutorThread(workspace.id, lesson.id).then((thread) => {
      setMessages(thread?.messages ?? []);
    });
  }, [workspace.id, lesson.id]);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, collapsed]);

  async function send(message: string, action: 'ask' | 'hint' | 'explain' | 'check' = 'ask') {
    if (busy || !message.trim()) return;
    setBusy(true);
    const userMessage: TutorMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
      mode,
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
                .map((item) => ({ role: item.role as 'user' | 'assistant', content: item.content })),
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
      await saveTutorThread({
        id: `${workspace.id}:${lesson.id}`,
        workspaceId: workspace.id,
        lessonId: lesson.id,
        messages: stored,
        updatedAt: new Date().toISOString(),
      });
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
      <p className="muted text-sm">
        {mode === 'live' ? 'Live tutor' : 'Sample tutor · Based on this lesson'}
      </p>
      {selectedText && (
        <div className="mt-3 rounded-lg p-3 text-sm" style={{ background: 'var(--accent-soft)' }}>
          <blockquote className="max-h-28 overflow-auto">{selectedText}</blockquote>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              className="btn"
              disabled={busy}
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
            style={{ background: message.role === 'user' ? 'var(--accent-soft)' : 'var(--bg-elevated)' }}
          >
            {message.content}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          disabled={busy}
          className="btn"
          onClick={() => void send('Give me a hint for this lesson.', 'hint')}
        >
          Hint
        </button>
        <button
          disabled={busy}
          className="btn"
          onClick={() => void send('Check my current exercise.', 'check')}
        >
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
        <button className="btn btn-primary" disabled={busy || !draft.trim()}>
          {busy ? 'Sending…' : 'Send'}
        </button>
      </form>
    </StudyPanel>
  );
}
