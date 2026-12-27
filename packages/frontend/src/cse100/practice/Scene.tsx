import { AvlScene, HeapScene, HuffmanScene, UnionFindScene } from './AdvancedScenes';
import { stops, type Exercise } from './model';

type Point = [number, number];
const treeLayout: Point[] = [
  [200, 32],
  [107, 106],
  [293, 106],
  [51, 180],
  [160, 180],
  [240, 180],
  [349, 180],
];
const graphLayout: Point[] = [
  [44, 106],
  [200, 29],
  [200, 183],
  [356, 106],
];
const weightLayout: Point[] = [
  [109, 47],
  [109, 165],
  [219, 106],
  [290, 47],
  [290, 165],
];

interface SceneProps {
  task: Exercise;
  stage: number;
  step: number;
  done: boolean;
  round: number;
  onPick: (index: number) => void;
}

export function Scene({ task, stage, step, done, round, onPick }: SceneProps) {
  if (task.topic === 'avl') {
    return (
      <AvlScene
        task={task}
        stage={stage}
        step={step}
        done={done}
        round={round}
        goal={task.goal}
        description={task.description}
        onPick={onPick}
      />
    );
  }
  if (task.topic === 'huffman') {
    return (
      <HuffmanScene
        task={task}
        stage={stage}
        step={step}
        done={done}
        round={round}
        goal={task.goal}
        description={task.description}
        onPick={onPick}
      />
    );
  }
  if (task.topic === 'unionfind') {
    return (
      <UnionFindScene
        task={task}
        stage={stage}
        step={step}
        done={done}
        round={round}
        goal={task.goal}
        description={task.description}
        onPick={onPick}
      />
    );
  }
  if (task.topic === 'heap') {
    return (
      <HeapScene
        task={task}
        stage={stage}
        step={step}
        done={done}
        round={round}
        goal={task.goal}
        description={task.description}
        onPick={onPick}
      />
    );
  }
  const tracing = stage === 1;
  const graded = stage === 3 && done;
  const current = tracing ? task.steps[step] : undefined;
  const seen = task.steps.slice(0, graded ? task.steps.length : tracing ? step + Number(done) : 0);
  const visited = seen.map((s) => s.at);
  const highlight = task.topic === 'graph' && !done ? undefined : current?.at;
  const nodeClass = (i: number) => (i === highlight ? 'now' : visited.includes(i) ? 'visited' : '');
  const layout = task.topic === 'graph' ? graphLayout : treeLayout;
  const nodes = task.topic === 'tree' ? task.nodes : stops;
  const graphStep = graded ? task.steps.at(-1) : current;
  function pick(i: number) {
    if (done) return;
    if (task.topic === 'graph') {
      if (stage === 3) return i;
      if (current && !visited.includes(i)) return current.choices.indexOf(stops[i]);
    }
    if (task.topic === 'tree' && current) {
      const child = i - (2 * current.at + 1);
      if (child === 0 || child === 1) return child;
    }
  }
  function caption() {
    if (stage === 3 && !done) return 'Fresh input · Submit the full sequence for feedback.';
    if (task.topic === 'graph' && graphStep) {
      return `${done ? graphStep.after : graphStep.before} · Settled ${seen.map((s) => s.token).join(' → ') || 'none'}`;
    }
    if (seen.length) {
      const moves = seen.map((s) =>
        task.topic === 'tree' ? task.nodes[s.at] + ' ' + s.token.toLowerCase() : s.token,
      );
      return (graded ? 'Reference · ' : 'Trace · ') + moves.join(' → ');
    }
    if (task.topic === 'tree')
      return tracing
        ? 'Start at the highlighted root.'
        : 'Smaller keys live to the left. Larger keys live to the right.';
    if (task.topic === 'hash')
      return tracing ? 'Begin at the highlighted slot.' : 'The last slot wraps to zero.';
    return 'Roads work in both directions. Each edge shows its travel time.';
  }
  return (
    <section className="ps-scene" aria-label="Problem diagram">
      <div className="ps-bar">
        <strong>{task.goal}</strong>
        <span>
          {stage === 3 ? 'Solo' : 'Round'} {round}
        </span>
      </div>
      <p className="sr-only">{task.description}</p>
      {task.topic === 'hash' ? (
        <div className="ps-table">
          <div className="ps-slots">
            {task.slots.map((v, i) => {
              const content = (
                <>
                  {i}
                  <b>{v ?? '–'}</b>
                </>
              );
              return stage === 3 && !done ? (
                <button
                  key={i}
                  type="button"
                  aria-label={`Probe slot ${i}`}
                  onClick={() => onPick(i)}
                >
                  {content}
                </button>
              ) : (
                <span key={i} className={nodeClass(i)}>
                  {content}
                </span>
              );
            })}
          </div>
          <p>× deleted · – never used</p>
        </div>
      ) : (
        <div className="ps-diagram">
          <svg viewBox="0 0 400 212" aria-hidden="true">
            {task.topic === 'tree'
              ? task.nodes.map((n, i) => {
                  if (!i || n === null) return null;
                  const parent = layout[(i - 1) >> 1];
                  return (
                    <line
                      key={i}
                      x1={parent[0]}
                      y1={parent[1]}
                      x2={layout[i][0]}
                      y2={layout[i][1]}
                      className={nodeClass(i)}
                    />
                  );
                })
              : task.edges.map(([a, b, w], i) => (
                  <g key={i}>
                    <line x1={layout[a][0]} y1={layout[a][1]} x2={layout[b][0]} y2={layout[b][1]} />
                    <text x={weightLayout[i][0]} y={weightLayout[i][1]}>
                      {w}
                    </text>
                  </g>
                ))}
          </svg>
          {nodes.map((v, i) => {
            if (v == null) return null;
            const style = { left: layout[i][0] / 4 + '%', top: (layout[i][1] / 212) * 100 + '%' };
            const choice = pick(i);
            return choice === undefined ? (
              <span key={i} style={style} className={nodeClass(i)}>
                {v}
              </span>
            ) : (
              <button
                key={i}
                type="button"
                aria-label={`Choose ${task.topic === 'graph' ? 'stop' : 'node'} ${v}`}
                style={style}
                onClick={() => onPick(choice)}
              >
                {v}
              </button>
            );
          })}
        </div>
      )}
      <p className="ps-trace">{caption()}</p>
    </section>
  );
}
