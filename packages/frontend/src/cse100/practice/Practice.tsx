import { saveLocal } from '../../storage/local';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CourseTrail } from '../CourseTrail';
import { studyTip } from '../StudyResources';
import { practiceKey, sectionFor, sectionName } from '../course';
import { exercise, freshCase, gradeSolo, labels, topics, type Exercise, type Topic } from './model';
import { checkRepair, repairs } from './repair';
import { Scene } from './Scene';
import './practice.css';

const phases = ['Quick quiz', 'Trace', 'C++ repair', 'Solo check'];
type Edits = [number, number];
type Feedback = { text: string; wrong?: boolean };

function Snippet({
  topic,
  edits,
  onEdit,
}: {
  topic: Topic;
  edits: Edits;
  onEdit: (next: Edits) => void;
}) {
  function field(i: 0 | 1) {
    const { label, options } = repairs[topic].fields[i];
    return (
      <select
        aria-label={label}
        value={edits[i]}
        onChange={(e) => {
          const next: Edits = [...edits];
          next[i] = Number(e.target.value);
          onEdit(next);
        }}
      >
        {options.map((v, index) => (
          <option value={index} key={v}>
            {v}
          </option>
        ))}
      </select>
    );
  }
  return (
    <>
      <div className="ps-snippet">
        {topic === 'tree' && (
          <>
            p = key &lt; p-&gt;key
            <br /> &nbsp; ? {field(0)}
            <br /> &nbsp; : {field(1)};
          </>
        )}
        {topic === 'hash' && (
          <>
            if ({field(0)})<br /> &nbsp; return false;
            <br />i = {field(1)};
          </>
        )}
        {topic === 'graph' && (
          <>
            int next = {field(0)};<br />
            if (next {field(1)} dist[v])
            <br /> &nbsp; dist[v] = next;
          </>
        )}
        {topic === 'avl' && (
          <>
            if (bf &lt; -1)
            <br /> &nbsp; return childBf &gt; 0
            <br /> &nbsp;&nbsp;&nbsp; ? {field(0)}
            <br /> &nbsp;&nbsp;&nbsp; : {field(1)};
          </>
        )}
        {topic === 'huffman' && (
          <>
            bool operator()(Node* a, Node* b) {'{'}
            <br /> &nbsp; return a-&gt;count {field(0)} b-&gt;count;
            <br />
            {'}'}
            <br />
            int w = left-&gt;count {field(1)} right-&gt;count;
          </>
        )}
        {topic === 'unionfind' && (
          <>
            return parent[x] = {field(0)};<br />
            if (parent[ra] {field(1)} parent[rb])
            <br /> &nbsp; std::swap(ra, rb);
          </>
        )}
        {topic === 'heap' && (
          <>
            if (right &lt; n &amp;&amp; heap[right] {field(0)} heap[left])
            <br /> &nbsp; small = right;
            <br />
            if (heap[small] {field(1)} heap[i])
            <br /> &nbsp; std::swap(heap[i], heap[small]);
          </>
        )}
      </div>
      <p className="ps-note">Local simulation of these choices only. No C++ compiler.</p>
    </>
  );
}

function CoachPrompt({ task, note }: { task: Exercise; note: string }) {
  const [copied, setCopied] = useState('');
  const [minutes, setMinutes] = useState(20);
  const text = useRef<HTMLTextAreaElement>(null);
  const prompt = `Help me practise ${labels[task.topic].toLowerCase()} for ${minutes} minutes. Ask one question at a time and wait for my answer.

My original Learning Lab exercise — ${task.description}
${note || 'Ask me to justify my next move.'}

Start with the first decision I struggled with. Give a hint only after my attempt. Then use a different input and wait for my entire trace before giving feedback. Use only original ungraded practice. Avoid graded work, course policy guesses and claims that you ran my code.`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied('Copied. Paste into a permitted study chat.');
    } catch {
      text.current?.focus();
      text.current?.select();
      setCopied('Text selected. Use Copy on your device.');
    }
  }
  return (
    <details className="ps-coach" onToggle={() => setCopied('')}>
      <summary>Make a coaching prompt</summary>
      <p>
        Review this message before copying it into a chat where study help is permitted. Nothing is
        sent automatically.
      </p>
      <label>
        Study time{' '}
        <select
          value={minutes}
          onChange={(e) => {
            setMinutes(Number(e.target.value));
            setCopied('');
          }}
        >
          {[10, 20, 40].map((n) => (
            <option value={n} key={n}>
              {n} minutes
            </option>
          ))}
        </select>
      </label>
      <textarea
        className="textarea"
        ref={text}
        rows={7}
        readOnly
        aria-label="Study prompt"
        value={prompt}
      />
      <div className="ps-actions">
        <button className="btn btn-primary" onClick={copy}>
          Copy prompt
        </button>
        <span role="status" aria-label="Copy status">
          {copied}
        </span>
      </div>
    </details>
  );
}

function Session({ topic }: { topic: Topic }) {
  const [guided, setGuided] = useState(() => exercise(topic));
  const [solo, setSolo] = useState<Exercise>();
  const [round, setRound] = useState(1);
  const [stage, setStage] = useState(0);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [lastIssue, setLastIssue] = useState('');
  const [hints, setHints] = useState(0);
  const [hintTotal, setHintTotal] = useState(0);
  const [retries, setRetries] = useState(0);
  const [edits, setEdits] = useState<Edits>([0, 0]);
  const [tokens, setTokens] = useState<string[]>([]);
  const [storageError, setStorageError] = useState(false);
  const [score, setScore] = useState({ right: 0, attempts: 0 });
  const question = stage === 0 ? guided.quiz : guided.steps[step];
  const repair = repairs[topic];
  const task = solo ?? guided;
  const tips = stage === 2 ? repair.hints : [...question.hints, question.why];
  const lastStep = step === guided.steps.length - 1;
  const title = useRef<HTMLHeadingElement>(null);
  const board = useRef<HTMLDivElement>(null);

  // Move focus with the decision change, before a learner can start the next input.
  const focusPending = useRef(false);
  useLayoutEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    const panel = board.current;
    if (!panel || !panel.offsetHeight) return;
    title.current?.focus({ preventScroll: true });
    const box = panel.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      if (box.height < window.innerHeight - 16) panel.scrollIntoView({ block: 'center' });
      else title.current?.scrollIntoView({ block: 'center' });
    }
  });
  function resetDecision() {
    setDone(false);
    setFeedback(undefined);
    setHints(0);
    focusPending.current = true;
  }
  function report(correct: boolean, text: string) {
    setFeedback({ text, wrong: !correct });
    setDone(correct);
    if (!correct) {
      setRetries((n) => n + 1);
      setLastIssue((stage === 2 ? repair.title : question.title) + ' ' + text);
    }
    focusPending.current = true;
  }
  function pick(index: number) {
    if (done) return;
    if (solo) {
      setTokens((prev) => [...prev, task.tokens[index]]);
      return;
    }
    if (stage === 2) return;
    const correct = index === question.answer;
    report(
      correct,
      correct
        ? 'Correct. ' + question.why
        : `You chose “${question.choices[index]}”. ${question.hints[0]}`,
    );
  }
  function run() {
    const result = checkRepair(guided, edits);
    report(
      !result.failure,
      `${result.passed}/${result.total} checks passed. ${result.failure ?? repair.hints[2]}`,
    );
  }
  function newSolo() {
    setStage(3);
    setSolo(freshCase(guided, solo));
    setTokens([]);
    resetDecision();
  }
  function next() {
    if (stage === 2) {
      newSolo();
      return;
    }
    if (stage === 1 && !lastStep) setStep(step + 1);
    else {
      setStage(stage + 1);
      setStep(0);
    }
    resetDecision();
  }
  function restart() {
    setGuided(freshCase(guided, solo));
    setSolo(undefined);
    setRound(round + 1);
    setStage(0);
    setStep(0);
    setEdits([0, 0]);
    setLastIssue('');
    setTokens([]);
    setRetries(0);
    setHintTotal(0);
    resetDecision();
  }
  function submit() {
    const result = gradeSolo(task, tokens);
    setStorageError(!saveLocal(practiceKey(topic), '1'));
    setScore({ right: score.right + Number(result.correct), attempts: score.attempts + 1 });
    setDone(true);
    setFeedback({ text: result.feedback, wrong: !result.correct });
    focusPending.current = true;
  }
  const soloTitle = !done
    ? 'Can you do it unaided?'
    : feedback?.wrong
      ? 'Review your first mismatch'
      : 'Correct on a fresh case';
  const soloNote = `I submitted ${tokens.join(' → ')}. ${feedback?.text ?? ''}`;
  const completed = done && solo;

  return (
    <div className="ps-station" ref={board}>
      <ol className="ps-steps" aria-label="Practice stages">
        {phases.map((label, i) => (
          <li key={label} aria-current={i === stage ? 'step' : undefined}>
            <span aria-hidden="true">{i < stage ? '✓' : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="ps-work">
        <Scene
          task={task}
          stage={stage}
          step={step}
          done={done}
          round={solo ? score.attempts + Number(!done) : round}
          onPick={pick}
        />
        <div className="ps-task">
          <div className="small-label">{stage === 1 ? 'Guided trace' : phases[stage]}</div>
          <h2 tabIndex={-1} ref={title}>
            {solo ? soloTitle : stage === 2 ? repair.title : question.title}
          </h2>
          <p>
            {solo
              ? done
                ? 'Your submitted sequence'
                : task.instructions
              : stage === 2
                ? repair.prompt
                : question.prompt}
          </p>
          {stage === 2 && (
            <Snippet
              topic={topic}
              edits={edits}
              onEdit={(nextEdits) => {
                setEdits(nextEdits);
                setDone(false);
                setFeedback({ text: 'Your choices changed. Run the checks again.' });
              }}
            />
          )}
          {solo && (
            <div className="ps-sequence" aria-live="polite">
              {tokens.join(' → ') || 'Choose your first step below'}
            </div>
          )}
          {!done && stage !== 2 && (
            <div className={stage === 0 ? 'ps-answers' : 'ps-picks'}>
              {(solo ? task.tokens : question.choices).map((label, i) => (
                <button type="button" className="btn" key={label} onClick={() => pick(i)}>
                  {stage === 0 && <span aria-hidden="true">{'ABC'[i]}</span>}
                  {label}
                </button>
              ))}
            </div>
          )}
          <div role="status" aria-label="Practice feedback">
            {feedback && (
              <p className={'ps-feedback' + (feedback.wrong ? ' ps-retry' : '')}>
                {feedback.text}
                {storageError && (
                  <p role="alert">
                    The attempt is visible here, but the course page couldn’t save its marker.{' '}
                    <button
                      className="text-link"
                      onClick={() => setStorageError(!saveLocal(practiceKey(topic), '1'))}
                    >
                      Retry save
                    </button>
                  </p>
                )}
                {completed && (
                  <strong>Reference · {task.steps.map((s) => s.token).join(' → ')}</strong>
                )}
              </p>
            )}
          </div>
          <div className="ps-actions">
            {solo ? (
              done ? (
                <>
                  <button className="btn btn-primary" onClick={newSolo}>
                    New solo case
                  </button>
                  <button className="btn" onClick={restart}>
                    New guided round
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary" disabled={!tokens.length} onClick={submit}>
                    Check sequence
                  </button>
                  <button
                    className="btn"
                    disabled={!tokens.length}
                    onClick={() => setTokens(tokens.slice(0, -1))}
                  >
                    Undo
                  </button>
                  <button className="btn" disabled={!tokens.length} onClick={() => setTokens([])}>
                    Clear
                  </button>
                </>
              )
            ) : done ? (
              <button className="btn btn-primary" onClick={next}>
                {stage === 0
                  ? 'Start the trace'
                  : stage === 2
                    ? 'Start a solo check'
                    : lastStep
                      ? 'Try the C++ repair'
                      : 'Next move'}{' '}
                →
              </button>
            ) : (
              <>
                {stage === 2 && (
                  <button className="btn btn-primary" onClick={run}>
                    Test my choices
                  </button>
                )}
                {hints < tips.length && (
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      setFeedback({ text: tips[hints] });
                      setHints(hints + 1);
                      setHintTotal(hintTotal + 1);
                    }}
                  >
                    {['Get a hint', 'Show the rule', 'Reveal this step'][hints]}
                  </button>
                )}
              </>
            )}
          </div>
          {storageError && (
            <p role="alert">
              The attempt is visible here, but the course page couldn’t save its marker.{' '}
              <button
                className="text-link"
                onClick={() => setStorageError(!saveLocal(practiceKey(topic), '1'))}
              >
                Retry save
              </button>
            </p>
          )}
          {completed && (
            <p className="ps-note">
              {score.right} of {score.attempts} solo cases correct on first submission. Guided
              attempts are separate.
            </p>
          )}
        </div>
      </div>
      <div className="ps-footer">
        <span>
          {hintTotal} {hintTotal === 1 ? 'hint' : 'hints'} · {retries} guided{' '}
          {retries === 1 ? 'retry' : 'retries'}
        </span>
        {solo && !done ? (
          <span>Feedback after submit</span>
        ) : (
          <CoachPrompt
            key={`${stage}-${round}-${step}-${score.attempts}-${lastIssue}`}
            task={task}
            note={solo ? soloNote : lastIssue}
          />
        )}
      </div>
    </div>
  );
}

export function Practice() {
  const [params, setParams] = useSearchParams();
  const section = sectionFor();
  const active = topics.find((t) => t === params.get('topic')) ?? 'tree';
  return (
    <main className="ps-lab">
      <CourseTrail id={active} area="Practice" />
      <h1>Advanced Data Structures</h1>
      <div className="ps-topics" role="group" aria-label="Choose a problem">
        {topics.map((topic) => (
          <button
            type="button"
            key={topic}
            aria-pressed={active === topic}
            onClick={() => setParams(topic === 'tree' ? {} : { topic })}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {topic === 'hash' ? (
                <>
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <path d="M9 5v14m6-14v14" />
                </>
              ) : topic === 'avl' ? (
                <>
                  <path d="M12 5 6 12m6-7 6 7M6 12l-2 7m14-7 2 7M8 8a6 6 0 0 1 8 0" />
                  <circle cx="12" cy="5" r="2.6" />
                  <circle cx="6" cy="12" r="2.6" />
                  <circle cx="18" cy="12" r="2.6" />
                </>
              ) : topic === 'huffman' ? (
                <>
                  <path d="M12 5 7 12m5-7 5 12M7 12l-3 7m3-7 3 7" />
                  <circle cx="12" cy="5" r="2.5" />
                  <circle cx="7" cy="12" r="2.5" />
                  <rect x="15" y="15" width="5" height="5" rx="1" />
                </>
              ) : topic === 'unionfind' ? (
                <>
                  <path d="M6 17V9m0 0-2 2m2-2 2 2M18 17l-5-7m0 0h3m-3 0v3" />
                  <circle cx="6" cy="6" r="2.6" />
                  <circle cx="18" cy="18" r="2.6" />
                  <circle cx="6" cy="18" r="2.6" />
                </>
              ) : topic === 'heap' ? (
                <>
                  <path d="M12 5 6 13m6-8 6 8M3 19h18" />
                  <circle cx="12" cy="5" r="2.6" />
                  <circle cx="6" cy="13" r="2.6" />
                  <circle cx="18" cy="13" r="2.6" />
                </>
              ) : (
                <>
                  <path d={topic === 'tree' ? 'M12 6 5 17M12 6l7 11' : 'M5 17 12 6l7 11z'} />
                  <circle cx="12" cy="5" r="3" />
                  <circle cx="5" cy="18" r="3" />
                  <circle cx="19" cy="18" r="3" />
                </>
              )}
            </svg>
            {labels[topic]}
          </button>
        ))}
      </div>
      {topics.map((topic) => (
        <div key={topic} hidden={active !== topic}>
          <Session topic={topic} />
        </div>
      ))}
      <div className="ps-bar ps-links">
        <Link to="/cse100/search">Foundation labs</Link>
        <Link to="/cse100/bst">Debug a tree search in C++ →</Link>
        <span>Scores reset when you leave. Only a solo attempt marker is saved.</span>
      </div>
      <details className="ps-sources">
        <summary>Study with your section materials</summary>
        <p>
          <strong>{sectionName(section)}</strong>
        </p>
        <p>{studyTip(section)}</p>
        <p>
          These original exercises carry no course credit. Check your section’s rules before using
          AI.
        </p>
        <p>
          <Link to="/cse100">Section materials and past exams →</Link>
        </p>
      </details>
    </main>
  );
}
