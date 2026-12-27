import { CourseTrail } from '../CourseTrail';
import { readBst, writeBst } from './storage';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DrawingCanvas } from '../../interactive/DrawingCanvas';
import { Diagram } from './Diagram';
import { Mentor } from './Mentor';
import { compileExpression } from './expression';
import { cppFile } from './exportCpp';
import type { Context } from './tutor';
import {
  cases,
  describeTree,
  direction,
  evaluate,
  lookup,
  practiceTarget,
  route,
  runCase,
  starter,
  transferTarget,
  type Run,
} from './search';
import './lesson.css';

const stages = ['learn', 'code', 'review'] as const;
const steps = ['Learn', 'Code', 'Apply'];

function download(source: string) {
  const url = URL.createObjectURL(new Blob([cppFile(source)], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lookup.cpp';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BstLesson() {
  const [params] = useSearchParams();
  const [index, setIndex] = useState(() => (params.get('stage') === 'code' ? 1 : 0));
  const stage = stages[index];
  const [complete, setComplete] = useState(() => stages.map((s) => readBst(s) === 'yes'));
  const [move, setMove] = useState(0);
  const [bad, setBad] = useState<number | null>(null);
  const [explain, setExplain] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const [source, setSource] = useState(() => readBst('expression') ?? starter);
  const [runs, setRuns] = useState<Run | null>(null);
  const [error, setError] = useState('');
  const [test, setTest] = useState(0);
  const [step, setStep] = useState(0);
  const [example, setExample] = useState(false);
  const [custom, setCustom] = useState('4');
  const [notice, setNotice] = useState('');
  const [draw, setDraw] = useState(false);
  const [grade, setGrade] = useState<number | null>(null);
  const code = stage === 'code',
    apply = stage === 'review';
  const run = code ? runs?.[test] : undefined;
  const frame = run?.frames[step];
  const target = run?.target ?? (apply ? transferTarget : example ? 4 : practiceTarget);
  const optimal = route(target);
  const path = run
    ? run.frames.slice(0, step + 1).flatMap((f) => (f.node === null ? [] : [f.node]))
    : optimal.slice(0, move + 1);
  const node = frame ? frame.node : (path.at(-1) ?? null);
  const current = lookup(node);
  const finalNode = move === optimal.length - 1;
  const required = runs?.slice(0, cases.length);
  const allPassed = required?.every((r) => r.passed);
  const next = current?.[direction(target, current.key)];
  const selectedMove =
    bad === null ? null : current?.left === bad ? 'left' : current?.right === bad ? 'right' : null;
  const context: Context = {
    stage,
    target,
    node,
    left: current?.left ?? null,
    right: current?.right ?? null,
    actual: frame?.move ?? selectedMove,
    expression: code ? source : '',
    path,
    problem: code ? error || (frame?.wrong ? frame.detail : '') : notice,
    tree: run?.empty ? 'Empty' : describeTree,
  };
  function mark() {
    setComplete((prev) => prev.map((item, i) => i === index || item));
    writeBst(stage, 'yes');
  }
  function resetPath() {
    setMove(0);
    setBad(null);
    setNotice('');
    setExplain(false);
    setGrade(null);
  }
  function change(i: number) {
    resetPath();
    setExample(false);
    setIndex(i);
    window.scrollTo(0, 0);
  }
  function select(i: number) {
    setTest(i);
    setStep(Math.max(0, runs?.[i].firstError ?? 0));
    setExplain(false);
  }
  function execute() {
    setExplain(false);
    try {
      const results = evaluate(source);
      const i = Math.max(
        0,
        results.findIndex((r) => !r.passed),
      );
      setRuns(results);
      setError('');
      setTest(i);
      setStep(Math.max(0, results[i].firstError));
      if (results.every((r) => r.passed)) mark();
    } catch (e) {
      setRuns(null);
      setError(e instanceof Error ? e.message : 'Check the expression and retry.');
    }
  }
  function tryKey() {
    if (!runs || !required || !custom) return;
    const trial = runCase(compileExpression(source), Number(custom));
    setRuns([...required, trial]);
    setTest(cases.length);
    setStep(Math.max(0, trial.firstError));
    setExplain(false);
  }
  function edit(value: string) {
    setSource(value);
    writeBst('expression', value);
    setRuns(null);
    setError('');
    setExplain(false);
    setStep(0);
    setTest(0);
  }
  function pick(key: number) {
    if (!current || finalNode) return;
    const side = direction(target, current.key);
    if (key !== next) {
      const adjacent = key === current.left || key === current.right;
      setNotice(
        adjacent
          ? `That side holds only values ${side === 'left' ? 'above' : 'below'} ${node}. Compare ${target} with ${node} and try again.`
          : `The pointer can only move one edge at a time. Choose a direct child of ${node}.`,
      );
      setBad(key);
      return;
    }
    setNotice(
      `${target} is ${side === 'left' ? 'smaller' : 'larger'} than ${node}. Moving ${side} to ${key} rules out the other side.`,
    );
    setBad(null);
    setExplain(false);
    setMove((m) => m + 1);
    if (!apply && key === target) mark();
  }
  function jump(s: number) {
    setExplain(false);
    setStep(s);
  }
  const nextPrompt = apply ? 'Which node should you visit next?' : 'Tap the next node on the tree.';
  const footer = example
    ? [
        'Start at the root, 8. The key 4 is smaller. Every node to the right is too large.',
        'Now p points to 3. Since 4 is larger than 3, follow its right child, 6.',
        'At 6, the target is smaller. Follow the left link to 4.',
        'The key matches. Return this node after four comparisons.',
      ][move]
    : code
      ? error
        ? 'Fix the expression on line 3 to plot its path.'
        : frame
          ? (frame.wrong ? 'Wrong turn. ' : '') + frame.detail
          : 'Run the tests to see the path your code takes.'
      : bad !== null
        ? notice
        : finalNode
          ? apply
            ? 'You reached a leaf. Which link would the search try next?'
            : 'You found 7 in four visits. The other four nodes were never inspected.'
          : notice ||
            (apply
              ? 'Start at 8 and trace the search for 13.'
              : 'The pointer p starts at 8. Tap a child to move it.');
  return (
    <main className="bst">
      <CourseTrail
        id="bst"
        area="C++ studio"
        progress={`${complete.filter(Boolean).length} of 3 practiced`}
      />
      <div className="bst-head">
        <h1>Binary search trees</h1>
        <nav aria-label="Lesson steps">
          {steps.map((s, i) => (
            <button
              key={s}
              aria-current={index === i ? 'step' : undefined}
              onClick={() => {
                if (index !== i) change(i);
              }}
            >
              <span>{complete[i] ? '✓' : i + 1}</span>
              {s}
            </button>
          ))}
        </nav>
      </div>
      <div className="bst-grid">
        <Diagram
          context={context}
          empty={!!run?.empty}
          selected={bad}
          pick={!code && !finalNode && !example ? pick : undefined}
          reveal={example || explain || !!frame?.move}
          footer={footer}
        />
        <section className="bst-guide">
          {code ? (
            <div className="bst-code">
              <div className="bst-row">
                <span className="bst-eyebrow">C++ · Debug the search</span>
                <button className="bst-text" onClick={() => edit(starter)}>
                  Reset code
                </button>
              </div>
              <h2>Fix the pointer update</h2>
              <p>
                Run the broken search. Then fix line 3 so it moves left for smaller keys and right
                for larger ones. The loop already handles matches.
              </p>
              <div className="bst-editor">
                <div>
                  <i>1</i>
                  <code>
                    <em>Node*</em> find(Node* p, int key) {'{'}
                  </code>
                </div>
                <div className={frame && !frame.move ? 'lit' : ''}>
                  <i>2</i>
                  <code>
                    {' '}
                    <em>while</em> (p &amp;&amp; p-&gt;key != key) {'{'}
                  </code>
                </div>
                <div className={'editable ' + (frame?.move ? 'lit' : '')}>
                  <i>3</i>
                  <code>p = </code>
                  <textarea
                    ref={editor}
                    rows={2}
                    aria-label="C++ pointer expression"
                    spellCheck={false}
                    autoCorrect="off"
                    autoCapitalize="none"
                    maxLength={512}
                    value={source}
                    onChange={(e) => edit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        execute();
                      }
                    }}
                  />
                  <code>;</code>
                </div>
                <div>
                  <i>4</i>
                  <code>{'  }'}</code>
                </div>
                <div className={frame && !frame.move ? 'lit' : ''}>
                  <i>5</i>
                  <code>
                    {' '}
                    <em>return</em> p;
                  </code>
                </div>
                <div>
                  <i>6</i>
                  <code>{'}'}</code>
                </div>
              </div>
              <div className="bst-row">
                <button className="bst-primary" onClick={execute}>
                  ▷ Run tests
                </button>
                {runs ? (
                  <button className="bst-text" onClick={() => download(source)}>
                    Download C++ ↓
                  </button>
                ) : (
                  <button className="bst-text" onClick={() => edit('')}>
                    Write from scratch
                  </button>
                )}
              </div>
              {frame && (
                <div className="bst-eval">
                  <code>key = {target}</code>
                  <code>{node === null ? 'p = nullptr' : 'p->key = ' + node}</code>
                  <b>
                    {!frame.move
                      ? node === null
                        ? 'Return nullptr'
                        : 'Return p'
                      : '→ ' +
                        (frame.move === 'stay'
                          ? 'p unchanged'
                          : frame.move === 'null'
                            ? 'nullptr'
                            : 'p->' + frame.move)}
                  </b>
                </div>
              )}
              {error && (
                <div role="alert" className="bst-err">
                  Line 3 · {error}
                </div>
              )}
              {runs && run && (
                <>
                  <div className="bst-row">
                    <div role="status">
                      Presets ·{' '}
                      <b>
                        {required?.filter((r) => r.passed).length} of {cases.length} passed
                      </b>
                      {runs[cases.length]?.passed === false && (
                        <p className="bst-err">
                          Custom trace failed for {runs[cases.length].target}.
                        </p>
                      )}
                    </div>
                    {allPassed ? (
                      <button className="bst-text" onClick={() => change(2)}>
                        Apply it →
                      </button>
                    ) : (
                      <button
                        className="bst-text"
                        onClick={() => select(runs.findIndex((r) => !r.passed))}
                      >
                        First error ↗
                      </button>
                    )}
                  </div>
                  <div className="bst-cases">
                    {runs.map((r, i) => (
                      <button
                        key={i}
                        aria-pressed={test === i}
                        onClick={() => select(i)}
                        className={r.passed ? 'pass' : 'fail'}
                      >
                        {r.passed ? '✓' : '×'} {cases[i]?.name ?? 'Custom'} · {r.target}
                      </button>
                    ))}
                  </div>
                  <div className="bst-row">
                    <button
                      className="bst-secondary"
                      disabled={!step}
                      onClick={() => jump(step - 1)}
                    >
                      ← Back
                    </button>
                    <span>
                      Step {step + 1} / {run.frames.length}
                    </span>
                    <button
                      className="bst-secondary"
                      disabled={step === run.frames.length - 1}
                      onClick={() => jump(step + 1)}
                    >
                      Next →
                    </button>
                  </div>
                  {frame?.wrong && (
                    <p className="bst-err">
                      Line 3 · {frame.detail}{' '}
                      {frame.move === 'left' || frame.move === 'right'
                        ? (frame.dest === null
                            ? 'That link is empty. '
                            : 'The dashed line shows your move. ') +
                          (next === null
                            ? 'The correct link leads to nullptr.'
                            : 'The green line follows the search rule.')
                        : frame.move === 'null'
                          ? 'This bypasses the next child.'
                          : ''}{' '}
                      {frame.move === 'stay'
                        ? 'The replay stopped to prevent an infinite loop.'
                        : null}
                    </p>
                  )}
                  <form
                    className="bst-custom"
                    onSubmit={(e) => {
                      e.preventDefault();
                      tryKey();
                    }}
                  >
                    <label htmlFor="extra-key">Try another key</label>
                    <input
                      id="extra-key"
                      type="number"
                      required
                      min="0"
                      max="99"
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                    />
                    <button className="bst-secondary">Trace</button>
                  </form>
                </>
              )}
              <details>
                <summary>How the code runs</summary>
                <p>
                  The browser evaluates one C++ pointer expression. Use comparisons, parentheses,{' '}
                  <code>condition ? yes : no</code>, and child pointers. The score covers six preset
                  inputs. A custom trace does not change that score. Download your program after
                  running the tests to compile it with a C++17 compiler.
                </p>
              </details>
            </div>
          ) : (
            <>
              <div className="bst-row">
                <span className="bst-eyebrow">
                  {apply ? 'Transfer exercise' : 'The search rule'}
                </span>
                <button className="bst-text" onClick={resetPath}>
                  Start over
                </button>
              </div>
              {example ? (
                <>
                  <h2>Follow a search for 4</h2>
                  <p>
                    A node holds a number and two links. The top node is called the root. The
                    pointer <code>p</code> keeps track of the one node we’re inspecting.
                  </p>
                  <div className="bst-eval">
                    <code>key = {target}</code>
                    <code>p-&gt;key = {node}</code>
                    <b>{finalNode ? 'Match' : target < node! ? 'Go left' : 'Go right'}</b>
                  </div>
                  <h3>
                    Step {move + 1} of {optimal.length}
                  </h3>
                  <p>
                    {finalNode
                      ? 'We visited only the nodes on one path. Now try a different key on your own.'
                      : 'The green line marks the next link. The faded nodes cannot contain the target.'}
                  </p>
                  <div className="bst-row">
                    <button
                      className="bst-secondary"
                      disabled={!move}
                      onClick={() => setMove(move - 1)}
                    >
                      Back
                    </button>
                    {finalNode ? (
                      <button
                        className="bst-primary"
                        onClick={() => {
                          resetPath();
                          setExample(false);
                        }}
                      >
                        Try it yourself →
                      </button>
                    ) : (
                      <button className="bst-primary" onClick={() => setMove(move + 1)}>
                        Follow pointer →
                      </button>
                    )}
                  </div>
                  {!finalNode && (
                    <button
                      className="bst-text"
                      onClick={() => {
                        resetPath();
                        setExample(false);
                      }}
                    >
                      Leave example
                    </button>
                  )}
                </>
              ) : apply ? (
                <>
                  <h2>Does the tree contain 13?</h2>
                  <p>
                    Try a new key without the code. Move the pointer one link at a time, then decide
                    what the function returns.
                  </p>
                  {finalNode ? (
                    <>
                      <h3>At 14, what happens next?</h3>
                      {[
                        'Return 14 as the nearest key',
                        'Follow left and return nullptr',
                        'Return to 10 and go left',
                      ].map((s, i) => (
                        <button
                          className="bst-answer-option"
                          key={s}
                          aria-pressed={grade === i}
                          onClick={() => {
                            setGrade(i);
                            if (i === 1) mark();
                          }}
                        >
                          {s}
                        </button>
                      ))}
                      {grade !== null && (
                        <p role="status">
                          {grade === 1
                            ? 'Exactly. 13 is smaller than 14, and there is no left child. The loop stops at nullptr.'
                            : grade === 0
                              ? 'This search requires an exact match. 14 is close, but it is not 13.'
                              : 'At 10 you already ruled out everything smaller than 10. Can going back help?'}
                        </p>
                      )}
                      {grade === 1 && (
                        <Link className="bst-primary" to="/cse100">
                          Back to course →
                        </Link>
                      )}
                    </>
                  ) : (
                    <h3>{nextPrompt}</h3>
                  )}
                </>
              ) : (
                <>
                  <h2>One comparison can rule out a whole branch.</h2>
                  <p>
                    Each circle is a node. Start at the top, called the root. For any node, every
                    key in its left branch is smaller and every key in its right branch is larger.
                  </p>
                  <div className="bst-rule">
                    <div>
                      Smaller <b>↙ Left</b>
                    </div>
                    <div>
                      Equal <b>✓ Found</b>
                    </div>
                    <div>
                      Larger <b>Right ↘</b>
                    </div>
                  </div>
                  {!finalNode && (
                    <button
                      className="bst-text"
                      onClick={() => {
                        resetPath();
                        setExample(true);
                      }}
                    >
                      ▷ Show me a worked example
                    </button>
                  )}
                  {finalNode ? (
                    <>
                      <h3>Found it. Why stop?</h3>
                      <p>
                        The pointer <code>p</code> now refers to the node holding 7. Return that
                        pointer. If you run out of nodes first, return <code>nullptr</code>.
                      </p>
                      <button className="bst-primary" onClick={() => change(1)}>
                        Write the C++ →
                      </button>
                    </>
                  ) : (
                    <>
                      <h3>Where should p go from {node}?</h3>
                      <p>
                        {move === 0
                          ? 'You want 7. It’s smaller than 8, so the entire right branch can be skipped.'
                          : `Compare 7 with ${node}. Which side could still contain 7?`}{' '}
                        {nextPrompt}
                      </p>
                      <div className="bst-choices">
                        {[current?.left, current?.right].map(
                          (k, i) =>
                            k != null && (
                              <button className="bst-secondary" key={k} onClick={() => pick(k)}>
                                {i === 0 ? '↙ Left' : 'Right ↘'} · {k}
                              </button>
                            ),
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
              {bad !== null && (
                <p className="bst-err" role="status">
                  {notice}
                </p>
              )}
            </>
          )}
        </section>
      </div>
      <Mentor
        context={context}
        comparisons={frame?.comparisons}
        show={() => setExplain(true)}
        editCode={() => {
          editor.current?.focus({ preventScroll: true });
          editor.current?.scrollIntoView?.({ block: 'center' });
        }}
      />
      <div className="bst-row bst-bottom">
        <button className="bst-secondary" onClick={() => setDraw(!draw)} aria-expanded={draw}>
          {draw ? 'Hide' : 'Open'} sketchpad
        </button>
        <a
          href="https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/BST.html"
          target="_blank"
          rel="noreferrer"
        >
          Further reading · OpenDSA ↗
        </a>
      </div>
      {draw && (
        <DrawingCanvas
          workspaceId="cse100"
          lessonId="bst-search"
          spec={{
            type: 'drawing-canvas',
            id: 'reasoning',
            title: 'Trace a search by hand',
            prompt:
              'Draw the same keys in ascending insertion order. How many nodes do you visit to find 14?',
            background: 'grid',
          }}
        />
      )}
    </main>
  );
}
