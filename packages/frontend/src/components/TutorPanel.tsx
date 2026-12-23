import { useEffect, useState } from 'react';
import type { Lesson, TutorMessage, Workspace } from '@learning-lab/shared';
import { askTutor } from '../lib/api';
import { lessonPlainText } from '../lib/lesson-text';
import { getTutorThread, saveTutorThread } from '../storage/db';

export function TutorPanel({
  workspace,
  lesson,
  selectedText,
  learnerActivity,
  collapsed,
  onToggle,
  onPractice,
}: {
  workspace: Workspace;
  lesson: Lesson;
  selectedText: string;
  learnerActivity: string;
  collapsed: boolean;
  onToggle: () => void;
  onPractice?: (action: 'hint' | 'check') => string | undefined;
}) {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'live' | 'offline'>('offline');

  useEffect(() => {
    getTutorThread(workspace.id, lesson.id).then((thread) => {
      setMessages(thread?.messages ?? []);
    });
  }, [workspace.id, lesson.id]);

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
              selectedText: selectedText || undefined,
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

  if (collapsed) {
    return (
      <aside className="panel flex items-start justify-center p-2">
        <button className="btn" onClick={onToggle}>
          Tutor
        </button>
      </aside>
    );
  }

  return (
    <aside className="panel tutor-panel">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="eyebrow">Tutor</p>
          <h2 className="text-xl">AI tutor</h2>
          <p className="muted text-sm">
            {mode === 'live'
              ? 'Live tutor using OpenAI and Exa'
              : 'Offline / sample tutor grounded in this lesson'}
          </p>
        </div>
        <button className="btn" onClick={onToggle}>
          Hide
        </button>
      </div>
      {selectedText && (
        <div className="mt-3 rounded-2xl p-3 text-sm" style={{ background: 'var(--accent-soft)' }}>
          Selected: {selectedText.slice(0, 160)}
          <button className="btn mt-2" onClick={() => void send(`Explain this: ${selectedText}`, 'explain')}>
            Explain selection
          </button>
        </div>
      )}
      <div className="tutor-log">
        {messages.length === 0 && (
          <p className="tutor-empty">Ask about this lesson, or use Hint and Check answer after an exercise.</p>
        )}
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
        className="tutor-compose"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <input
          className="input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about this lesson"
        />
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Asking…' : 'Send'}
        </button>
      </form>
    </aside>
  );
}
