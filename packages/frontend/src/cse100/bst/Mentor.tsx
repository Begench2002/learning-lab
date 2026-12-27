import { useEffect, useRef, useState } from 'react';
import { fetchHealth } from '../../lib/api';
import { getHelp, localHelp, type Context } from './tutor';
import { hasDeviceAI, onDevice } from './coach';
type Exchange = { question: string; reply: string; source: string; context: Context };

function Lens({ c, question }: { c: Context; question: string }) {
  if (/height|complexity|big o/i.test(question))
    return (
      <div className="bst-lens">
        <div>7 keys · maximum visits</div>
        <div className="bst-meter">
          <b>Balanced</b>
          {[1, 2, 3].map((i) => (
            <i key={i} />
          ))}
          3
        </div>
        <div className="bst-meter">
          <b>Chain</b>
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <i key={i} />
          ))}
          7
        </div>
      </div>
    );
  if (c.node === null || c.node === c.target)
    return (
      <div className="bst-lens">
        <code>{c.node === null ? 'p = nullptr → search stopped' : 'p->key == key → found'}</code>
      </div>
    );
  const smaller = c.target < c.node;
  return (
    <div className="bst-lens">
      <div>
        Target {c.target} {smaller ? ' < ' : ' > '}
        {c.node} · follow {smaller ? 'left' : 'right'}
      </div>
      <div className="bst-fork">
        <span className={smaller ? 'good' : ''}>↙ {c.left ?? 'null'}</span>
        <b>{c.node}</b>
        <span className={!smaller ? 'good' : ''}>{c.right ?? 'null'} ↘</span>
      </div>
    </div>
  );
}

export function Mentor({
  context,
  comparisons,
  show,
  editCode,
}: {
  context: Context;
  comparisons?: string[];
  show: () => void;
  editCode: () => void;
}) {
  const answer = useRef<HTMLDivElement>(null);
  const [remote, setRemote] = useState(false);
  const [device, setDevice] = useState(false);
  const [mode, setMode] = useState('local');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Exchange[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void hasDeviceAI().then((ok) => {
      if (alive && ok) {
        setDevice(true);
        setMode('device');
      }
    });
    if (location.protocol !== 'file:')
      void fetchHealth().then((h) => {
        if (alive) setRemote(!!h.liveAi);
      });
    return () => {
      alive = false;
    };
  }, []);
  const latest = messages.at(-1);
  const last = latest && JSON.stringify(latest.context) === JSON.stringify(context) ? latest : undefined;
  const previous = last ? messages.slice(0, -1) : messages;
  useEffect(() => {
    if (last) answer.current?.scrollIntoView?.({ block: 'nearest' });
  }, [last]);
  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    show();
    setDraft('');
    setBusy(true);
    let source = 'Guided hint',
      reply = localHelp(context, question);
    try {
      if (mode === 'device') {
        const generated = await onDevice(context, question);
        if (generated) {
          source = 'On-device AI';
          reply = generated;
        }
      }
      if (mode === 'remote') {
        const history = messages
          .filter((m) => m.source === 'AI tutor')
          .flatMap((m) => [
            { role: 'user' as const, content: m.question },
            { role: 'assistant' as const, content: m.reply },
          ]);
        const result = await getHelp(context, question, history);
        if (result.mode === 'live') {
          reply = result.reply;
          source = 'AI tutor';
        }
      }
    } catch {
      /* Keep the deterministic hint available. */
    }
    if (mode !== 'local' && source === 'Guided hint') source = 'AI unavailable · Guided hint';
    setMessages((prev) => [...prev.slice(-9), { question, reply, context, source }]);
    setBusy(false);
  }
  const prompts = [
    'Explain this step',
    context.stage === 'code'
      ? context.problem
        ? 'Why did my code fail?'
        : 'How does ?: work?'
      : 'What is nullptr?',
    'Why does height matter?',
  ];
  return (
    <section className="bst-mentor">
      <div className="bst-row">
        <h2>
          <span aria-hidden="true">✧</span> Tutor
        </h2>
        {remote || device ? (
          <select
            aria-label="Tutor mode"
            disabled={busy}
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="local">Guided hints</option>
            {device && <option value="device">On-device AI</option>}
            {remote && <option value="remote">AI tutor</option>}
          </select>
        ) : (
          <span className="bst-sub">Guided hints · offline</span>
        )}
      </div>
      {mode === 'remote' && (
        <p className="bst-sub">
          Sending a question shares this exercise, your expression and recent AI messages with the tutor
          service.
        </p>
      )}
      {previous.length > 0 && (
        <details>
          <summary>Previous questions ({previous.length})</summary>
          {previous.map((m, i) => (
            <p key={i}>
              <b>{m.question}</b> · {m.reply}
            </p>
          ))}
        </details>
      )}
      <div aria-live="polite">
        {busy ? (
          <p>Checking the current step…</p>
        ) : (
          last && (
            <div className="bst-answer" ref={answer}>
              <div>
                <small>
                  {last.source} · {last.question}
                </small>
                <p>{last.reply}</p>
              </div>
              <div className="bst-inspect">
                {context.stage === 'code' && (
                  <div className="bst-snapshot">
                    <div className="bst-row">
                      <b>Line 3</b>
                      <button className="bst-text" onClick={editCode}>
                        Edit line 3
                      </button>
                    </div>
                    <code>{context.expression || 'Empty expression'}</code>
                    {comparisons?.map((comparison, index) => (
                      <code key={index}>{comparison}</code>
                    ))}
                    {context.actual && (
                      <strong>
                        {context.actual === 'stay'
                          ? 'p stays at ' + context.node
                          : context.actual === 'null'
                            ? 'p becomes nullptr'
                            : `Your move · ${context.actual} to ${context[context.actual] ?? 'nullptr'}`}
                      </strong>
                    )}
                  </div>
                )}
                <Lens c={last.context} question={last.question} />
              </div>
            </div>
          )
        )}
      </div>
      <div className="bst-prompts">
        {prompts.map((q) => (
          <button key={q} disabled={busy} onClick={() => void ask(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
      >
        <input
          value={draft}
          aria-label="Question for tutor"
          maxLength={800}
          placeholder={
            mode === 'local'
              ? 'Ask about pointers, the current move or search time…'
              : 'Ask about your code or the current node…'
          }
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="bst-primary" disabled={busy || !draft.trim()}>
          Ask ↑
        </button>
      </form>
    </section>
  );
}
