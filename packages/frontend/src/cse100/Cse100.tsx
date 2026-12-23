import { Challenge } from './Challenge';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DrawingCanvas } from '../interactive/DrawingCanvas';
import { labs, sources } from './content';
import { keys, traces } from './traces';
import './labs.css';

const completeKey = (slug: string) => 'cse100:v1:' + slug;

function Tree({ chain, path }: { chain: boolean; path: number[] }) {
  const points = keys.map((k) =>
    chain
      ? [26 + (k - 1) * 41, 23 + (k - 1) * 23]
      : [26 + (k - 1) * 41, k === 4 ? 23 : k % 2 === 0 ? 92 : 161],
  );
  const parents = chain ? [0, 1, 2, 3, 4, 5, 6] : [2, 4, 2, 0, 6, 4, 6];
  return (
    <svg
      viewBox="0 0 298 184"
      aria-label={chain ? 'Right chain from 1 to 7' : 'Root 4, children 2 and 6, leaves 1, 3, 5, 7'}
      role="img"
    >
      {parents.map(
        (p, i) =>
          p > 0 && (
            <line
              key={i}
              x1={points[p - 1][0]}
              y1={points[p - 1][1]}
              x2={points[i][0]}
              y2={points[i][1]}
              stroke={path.includes(i + 1) ? 'currentColor' : '#536181'}
              strokeWidth="2"
            />
          ),
      )}
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle
            r="18"
            fill={path.includes(i + 1) ? 'currentColor' : '#202e4b'}
            stroke={path.at(-1) === i + 1 ? 'white' : 'none'}
            strokeWidth="3"
          />
          <text
            textAnchor="middle"
            y="5"
            fontSize="15"
            fill={path.includes(i + 1) ? '#101934' : 'white'}
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Experiment({ index }: { index: number }) {
  const lab = labs[index];
  const size = index === 0 ? 15 : 7;
  const [target, setTarget] = useState(size);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const paths = traces(index, target);
  const end = Math.max(...paths.map((path) => path.length));
  const done = step === end;
  useEffect(() => {
    if (!running || done) return;
    const timer = window.setTimeout(() => setStep(step + 1), 540);
    return () => clearTimeout(timer);
  }, [step, running, done]);

  function seek(n: number) {
    setRunning(false);
    setStep(n);
  }
  function explainStep() {
    if (index === 1)
      return `The vector already has ${target * 10}. The list has followed ${step - 1} pointers to index ${step - 1}.`;
    const fast = paths[index === 0 ? 1 : 0];
    const current = fast[step - 1];
    const method = index === 0 ? 'Binary search' : 'The balanced tree';
    if (step >= fast.length)
      return `${method} found ${target} in ${fast.length} visits. The other search is still at ${step}.`;
    return `${method} checked ${current}. Since ${target} is ${target < current ? 'smaller' : 'larger'}, go ${target < current ? 'left' : 'right'} next.`;
  }
  const label = index === 1 ? 'Index' : 'Key';
  const display = (k: number) => (index === 1 ? k - 1 : k);
  return (
    <section className="trace-board">
      <div className="trace-tools">
        <label>
          {label}{' '}
          <select
            value={target}
            onChange={(e) => {
              setTarget(Number(e.target.value));
              seek(0);
            }}
          >
            {Array.from({ length: size }, (_, i) => (
              <option key={i} value={i + 1}>
                {display(i + 1)}
              </option>
            ))}
          </select>
        </label>
        <span>
          Step {step} / {end}
        </span>
      </div>
      <div className={index === 2 ? 'trace-trees' : ''}>
        {paths.map((path, row) => {
          const seen = path.slice(0, step);
          return (
            <div key={row} className="trace-row">
              <div className="trace-tools">
                <strong>{lab.rows[row]}</strong>
                <span>
                  {seen.length} {seen.length === 1 ? 'visit' : 'visits'}
                </span>
              </div>
              {index === 2 ? (
                <Tree chain={row === 1} path={seen} />
              ) : (
                <div className={index === 1 && row ? 'trace-cells linked' : 'trace-cells'}>
                  {Array.from({ length: size }, (_, i) => (
                    <span
                      key={i}
                      className={seen.includes(i + 1) ? 'visited' : ''}
                      aria-current={seen.at(-1) === i + 1}
                    >
                      {index === 1 ? (i + 1) * 10 : i + 1}
                    </span>
                  ))}
                </div>
              )}
              <div className="trace-caption">
                {index === 2 && !step
                  ? 'Insert ' + (row ? '1 2 3 4 5 6 7' : '4 2 6 1 3 5 7')
                  : seen.length
                    ? (index === 1 ? 'Index ' : '') +
                      seen.map(display).join(' → ') +
                      (seen.length === path.length ? ' ✓' : '')
                    : index === 1
                      ? 'Index 0 holds 10'
                      : 'Ready'}{' '}
                · {lab.costs[row]} worst case
              </div>
            </div>
          );
        })}
      </div>
      <div className="trace-controls">
        <button onClick={() => seek(0)}>Reset</button>
        <button disabled={!step} onClick={() => seek(step - 1)}>
          Back
        </button>
        <button disabled={done} onClick={() => seek(step + 1)}>
          Step
        </button>
        <button
          onClick={() => {
            if (done) setStep(0);
            setRunning(done || !running);
          }}
        >
          {done ? 'Replay' : running ? 'Pause' : 'Run ▶'}
        </button>
      </div>
      <p role="status">
        {done
          ? (index === 1 ? 'Value ' + target * 10 + ' found. ' : 'Key ' + target + ' found. ') +
            paths[0].length +
            ' vs ' +
            paths[1].length +
            ' visits. Try another ' +
            label.toLowerCase() +
            '.'
          : step
            ? explainStep()
            : 'Which finishes first? Choose Step to inspect one item in each structure.'}
      </p>
    </section>
  );
}

export function Cse100() {
  const { lab } = useParams();
  const index = Math.max(
    0,
    labs.findIndex((item) => item.slug === lab),
  );
  const [passed, setPassed] = useState(() =>
    labs.map((item) => {
      try {
        return localStorage.getItem(completeKey(item.slug)) === '1';
      } catch {
        return false;
      }
    }),
  );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index]);
  return (
    <main className="cse">
      <div className="cse-top">
        <Link to="/">← Library</Link>
        <span>
          CSE 100 · {passed.filter(Boolean).length} of 3 checks passed
        </span>
      </div>
      <nav aria-label="CSE 100 labs">
        {labs.map((item, i) => (
          <Link
            key={item.slug}
            to={'/cse100/' + item.slug}
            aria-current={i === index ? 'page' : undefined}
          >
            <b>{passed[i] ? '✓' : '0' + (i + 1)}</b>
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>
      <Link className="panel cse-studio" to="/cse100/bst">
        <span>
          <strong>C++ studio</strong>
          Follow a tree search and debug it yourself
        </span>
        <span aria-hidden="true">→</span>
      </Link>
      <Lesson
        key={index}
        index={index}
        complete={() => {
          setPassed((old) => old.map((v, i) => v || i === index));
          try {
            localStorage.setItem(completeKey(labs[index].slug), '1');
          } catch {
            /* Session only */
          }
        }}
      />
      <details className="panel p-5 mt-4">
        <summary>Course sources &amp; scope</summary>
        <p className="muted my-3">
          Independent UC San Diego study guide. These three original labs follow selected textbook
          topics. The Winter 2027 lesson order and assessments are unconfirmed. Practice papers are
          from earlier offerings.
        </p>
        {sources.map(([title, url]) => (
          <a key={url} className="block my-2" href={url} target="_blank" rel="noreferrer">
            {title} ↗
          </a>
        ))}
      </details>
    </main>
  );
}

function Lesson({ index, complete }: { index: number; complete: () => void }) {
  const lab = labs[index];
  const [choice, setChoice] = useState(-1);
  const [draw, setDraw] = useState(false);
  const right = choice === lab.answer;
  const [solved, setSolved] = useState(false);
  return (
    <>
      <p className="eyebrow">Guided challenge</p>
      <h1>{['Cut the search in half', 'Follow the pointers', 'Build a shorter tree'][index]}</h1>
      <p className="cse-lead">{lab.intro}</p>
      <Challenge index={index} solved={() => setSolved(true)} />
      {solved && (
        <div className="lab-columns mt-4">
          <section className="panel p-5">
            <strong className="lab-label">CHECK YOUR UNDERSTANDING</strong>
            <p className="my-4">{lab.task}</p>
            {lab.choices.map((text, i) => (
              <button
                className="btn"
                key={text}
                aria-pressed={choice === i}
                onClick={() => {
                  setChoice(i);
                  if (i === lab.answer) complete();
                }}
              >
                {text}
              </button>
            ))}
            {choice >= 0 && (
              <p role="status" className="my-3">
                {right ? 'Correct. ' + lab.why : 'Try again. ' + lab.hint}
              </p>
            )}
            {right && (
              <Link to={index < 2 ? '/cse100/' + labs[index + 1].slug : '/'}>
                {index < 2 ? 'Next lab →' : 'Return to library →'}
              </Link>
            )}
          </section>
        </div>
      )}
      <details className="panel p-5 mt-4">
        <summary>Watch a worked example</summary>
        <p className="muted my-4">{lab.intro}</p>
        <Experiment index={index} />
      </details>
      <details className="panel p-5 mt-4">
        <summary>Trace the C++ code</summary>
        <pre className="mt-4 overflow-auto text-sm">{lab.code}</pre>
      </details>
      <button className="btn mt-4" onClick={() => setDraw(!draw)} aria-expanded={draw}>
        {draw ? 'Hide sketchpad' : 'Open sketchpad'}
      </button>
      {draw && (
        <DrawingCanvas
          spec={{
            type: 'drawing-canvas',
            id: 'notes',
            background: 'grid',
            title: 'Sketch your reasoning',
            prompt: lab.prompt,
          }}
          workspaceId="cse100"
          lessonId={lab.slug}
        />
      )}
    </>
  );
}
