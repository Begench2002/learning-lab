import type {
  AvlExerciseData,
  HeapExerciseData,
  HuffmanExerciseData,
  HuffmanTreeNode,
  UnionFindExerciseData,
} from './advancedModels';

interface CommonSceneProps {
  stage: number;
  step: number;
  done: boolean;
  round: number;
  goal: string;
  description: string;
  onPick: (index: number) => void;
}

const heapTreeLayout: [number, number][] = [
  [200, 30],
  [108, 96],
  [292, 96],
  [54, 162],
  [162, 162],
  [238, 162],
  [346, 162],
];

// ---------------------------------------------------------------------------
// 1. AVL Scene
// ---------------------------------------------------------------------------
export function AvlScene({
  task,
  stage,
  step,
  done,
  round,
  goal,
  description,
  onPick,
}: CommonSceneProps & { task: AvlExerciseData }) {
  const tracing = stage === 1;
  const graded = stage === 3 && done;
  const hideBf = stage === 3 && !done;
  const showAfter = graded || (tracing && step === 2 && done);
  const nodes = showAfter ? task.after : task.before;

  const unbalancedIdx = task.before.findIndex((n) => n.unbalanced);
  const childIdx = task.before.findIndex((n) => n.parent === unbalancedIdx);
  const activeIdx = showAfter
    ? -1
    : tracing
      ? step === 1
        ? childIdx
        : unbalancedIdx
      : -1;

  const caption = showAfter
    ? `Balanced (${task.caseName} fixed). Every node now has |BF| ≤ 1.`
    : hideBf
      ? 'Fresh tree · BF hidden. Compute heights and submit all 3 moves.'
      : tracing
        ? `BF = h(R) − h(L). Newly inserted key: ${task.inserted}.`
        : `BF = h(R) − h(L). Node with |BF| = 2 needs a rotation.`;

  return (
    <section className="ps-scene" aria-label="Problem diagram">
      <div className="ps-bar">
        <strong>{goal}</strong>
        <span>
          {stage === 3 ? 'Solo' : 'Round'} {round}
        </span>
      </div>
      <p className="sr-only">{description}</p>
      <div className="ps-diagram">
        <svg viewBox="0 0 400 212" aria-hidden="true">
          {nodes.map((n, i) => {
            if (n.parent === null) return null;
            const p = nodes[n.parent];
            const lit = showAfter || i === activeIdx || n.parent === activeIdx;
            return (
              <line
                key={i}
                x1={p.x}
                y1={p.y}
                x2={n.x}
                y2={n.y}
                className={lit ? 'visited' : ''}
              />
            );
          })}
        </svg>
        {nodes.map((n, i) => {
          const style = { left: n.x / 4 + '%', top: (n.y / 212) * 100 + '%' };
          const isNow = i === activeIdx || (!tracing && !showAfter && !hideBf && Boolean(n.unbalanced));
          const cls = showAfter ? 'visited' : isNow ? 'now' : n.inserted ? 'ps-new-node' : '';
          const bfText = n.bf > 0 ? `+${n.bf}` : String(n.bf);
          const clickableChild =
            tracing && !done && (step === 0 || step === 1) && n.parent === activeIdx;
          const dirChoice = clickableChild ? (n.x < nodes[activeIdx].x ? 0 : 1) : undefined;

          return clickableChild && dirChoice !== undefined ? (
            <button
              key={i}
              type="button"
              style={style}
              aria-label={`Choose node ${n.key}`}
              onClick={() => onPick(dirChoice)}
            >
              {n.key}
              {!hideBf && <em className="ps-bf">{bfText}</em>}
            </button>
          ) : (
            <span key={i} style={style} className={cls}>
              {n.key}
              {!hideBf && (
                <em className={'ps-bf' + (Math.abs(n.bf) >= 2 ? ' ps-bf-bad' : '')}>{bfText}</em>
              )}
            </span>
          );
        })}
      </div>
      <p className="ps-trace">{caption}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2. Huffman Scene
// ---------------------------------------------------------------------------
function layoutHuffmanSubtree(
  id: string,
  nodes: Record<string, HuffmanTreeNode>,
  xMin: number,
  xMax: number,
  depth: number,
  maxDepth: number,
  out: Array<{
    id: string;
    label: string;
    weight: number;
    code?: string;
    isLeaf: boolean;
    x: number;
    y: number;
    parentX?: number;
    parentY?: number;
    bit?: '0' | '1';
  }>,
  parent?: { x: number; y: number; bit: '0' | '1' },
) {
  const node = nodes[id];
  const x = (xMin + xMax) / 2;
  const y = maxDepth === 0 ? 105 : 28 + (depth / Math.max(1, maxDepth)) * 144;
  out.push({
    id,
    label: node.label,
    weight: node.weight,
    code: node.code,
    isLeaf: !node.left && !node.right,
    x,
    y,
    parentX: parent?.x,
    parentY: parent?.y,
    bit: parent?.bit,
  });
  if (node.left && node.right) {
    const mid = (xMin + xMax) / 2;
    layoutHuffmanSubtree(node.left, nodes, xMin, mid, depth + 1, maxDepth, out, {
      x,
      y,
      bit: '0',
    });
    layoutHuffmanSubtree(node.right, nodes, mid, xMax, depth + 1, maxDepth, out, {
      x,
      y,
      bit: '1',
    });
  }
}

function treeDepth(id: string, nodes: Record<string, HuffmanTreeNode>): number {
  const n = nodes[id];
  if (!n || (!n.left && !n.right)) return 0;
  return 1 + Math.max(n.left ? treeDepth(n.left, nodes) : 0, n.right ? treeDepth(n.right, nodes) : 0);
}

export function HuffmanScene({
  task,
  stage,
  step,
  done,
  round,
  goal,
  description,
}: CommonSceneProps & { task: HuffmanExerciseData }) {
  const tracing = stage === 1;
  const graded = stage === 3 && done;
  const hideTree = stage === 0 || (stage === 3 && !done) || (tracing && step === 0 && !done);
  const stageIdx = graded
    ? 3
    : tracing
      ? step === 0
        ? done
          ? 1
          : 0
        : step === 1
          ? done
            ? 3
            : 1
          : 3
      : 0;
  const snap = task.stages[stageIdx];
  const maxW = Math.max(...task.symbols.map((s) => s.weight));

  const positioned: Parameters<typeof layoutHuffmanSubtree>[6] = [];
  if (!hideTree) {
    const roots = snap.queueIds;
    const band = 380 / roots.length;
    const maxD = Math.max(...roots.map((r) => treeDepth(r, snap.nodes)));
    roots.forEach((rootId, idx) => {
      layoutHuffmanSubtree(
        rootId,
        snap.nodes,
        10 + idx * band,
        10 + (idx + 1) * band,
        0,
        Math.max(1, maxD),
        positioned,
      );
    });
  }

  const revealCodes = graded || (tracing && step >= 2 && done);
  const caption =
    stage === 3 && !done
      ? 'Fresh frequencies · Compute code bit lengths for A, B, C, D.'
      : stageIdx === 3 && !revealCodes
        ? 'Complete Huffman tree (left = 0, right = 1). Count the edges from the root to each leaf.'
        : snap.caption;

  return (
    <section className="ps-scene" aria-label="Problem diagram">
      <div className="ps-bar">
        <strong>{goal}</strong>
        <span>
          {stage === 3 ? 'Solo' : 'Round'} {round}
        </span>
      </div>
      <p className="sr-only">{description}</p>
      {hideTree ? (
        <div className="ps-huff-list">
          {task.symbols.map((sym) => (
            <div key={sym.name} className="ps-huff-row">
              <strong>{sym.name}</strong>
              <div className="ps-huff-bar">
                <i style={{ width: `${Math.max(18, Math.round((sym.weight / maxW) * 100))}%` }} />
              </div>
              <span>{sym.weight}</span>
            </div>
          ))}
          <p className="ps-huff-legend">Min-priority queue merges the two smallest frequencies first.</p>
        </div>
      ) : (
        <div className="ps-diagram">
          <svg viewBox="0 0 400 212" aria-hidden="true">
            {positioned.map(
              (n) =>
                n.parentX !== undefined &&
                n.parentY !== undefined && (
                  <g key={n.id}>
                    <line
                      x1={n.parentX}
                      y1={n.parentY}
                      x2={n.x}
                      y2={n.y}
                      className={stageIdx === 3 ? 'visited' : ''}
                    />
                    {stageIdx === 3 && n.bit && (
                      <text
                        x={(n.parentX + n.x) / 2 + (n.bit === '0' ? -11 : 11)}
                        y={(n.parentY + n.y) / 2}
                      >
                        {n.bit}
                      </text>
                    )}
                  </g>
                ),
            )}
          </svg>
          {positioned.map((n) => {
            const style = { left: n.x / 4 + '%', top: (n.y / 212) * 100 + '%' };
            const isMerged = n.id === snap.mergedId;
            return (
              <span
                key={n.id}
                style={style}
                className={'ps-huff-node ' + (isMerged ? 'now' : n.isLeaf ? 'visited' : '')}
              >
                {n.isLeaf ? `${n.label}:${n.weight}` : n.weight}
                {revealCodes && n.isLeaf && n.code && <em className="ps-code-tag">{n.code}</em>}
              </span>
            );
          })}
        </div>
      )}
      <p className="ps-trace">{caption}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 3. Union-Find Scene (Up-Tree Forest + Backing parent[] Array)
// ---------------------------------------------------------------------------
export function UnionFindScene({
  task,
  stage,
  step,
  done,
  round,
  goal,
  description,
  onPick,
}: CommonSceneProps & { task: UnionFindExerciseData }) {
  const tracing = stage === 1;
  const graded = stage === 3 && done;
  const snapIdx = graded
    ? 2
    : tracing
      ? step === 0
        ? done
          ? 1
          : 0
        : step === 1
          ? 1
          : done
            ? 2
            : 1
      : 0;
  const snap = task.snapshots[snapIdx];
  const parent = snap.parent;

  // Compute clean depth & x positions for every node 0..4
  const depthOf = (id: number): number => {
    let d = 0,
      cur = id;
    while (parent[cur] >= 0 && d < 5) {
      cur = parent[cur];
      d++;
    }
    return d;
  };
  const depths = parent.map((_, i) => depthOf(i));
  const byDepth: number[][] = [[], [], []];
  depths.forEach((d, i) => byDepth[Math.min(2, d)].push(i));

  const coords: Array<[number, number]> = Array.from({ length: 5 }, () => [200, 100]);
  const ys = [36, 106, 174];
  byDepth.forEach((row, d) => {
    row.forEach((nodeId, idx) => {
      const x = ((idx + 1) / (row.length + 1)) * 360 + 20;
      coords[nodeId] = [x, ys[d]];
    });
  });

  const caption =
    stage === 3 && !done
      ? 'Fresh disjoint sets · Submit the 3 node IDs in order.'
      : snap.caption;

  return (
    <section className="ps-scene" aria-label="Problem diagram">
      <div className="ps-bar">
        <strong>{goal}</strong>
        <span>
          {stage === 3 ? 'Solo' : 'Round'} {round}
        </span>
      </div>
      <p className="sr-only">{description}</p>
      <div className="ps-diagram ps-uf-diagram">
        <svg viewBox="0 0 400 202" aria-hidden="true">
          {parent.map((p, i) => {
            if (p < 0) return null;
            const [x1, y1] = coords[i];
            const [x2, y2] = coords[p];
            const lit = snap.highlight.includes(i) && snap.highlight.includes(p);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={lit ? 'now' : ''} />;
          })}
        </svg>
        {parent.map((p, i) => {
          const style = { left: coords[i][0] / 4 + '%', top: (coords[i][1] / 202) * 100 + '%' };
          const isRoot = p < 0;
          const isHi = snap.highlight.includes(i);
          const clickable = stage === 3 && !done;
          return clickable ? (
            <button
              key={i}
              type="button"
              style={style}
              aria-label={`Choose node ${i}`}
              onClick={() => onPick(i)}
            >
              {i}
            </button>
          ) : (
            <span key={i} style={style} className={isHi ? 'now' : isRoot ? 'visited' : ''}>
              {i}
              {isRoot && <em className="ps-bf">sz {-p}</em>}
            </span>
          );
        })}
      </div>
      <div className="ps-slots ps-mini-slots" aria-label="Parent array">
        {parent.map((v, i) => (
          <span key={i} className={snap.highlight.includes(i) ? 'now' : ''}>
            {i}
            <b>{v}</b>
          </span>
        ))}
      </div>
      <p className="ps-huff-legend">parent[i]: negative = −size of root’s tree</p>
      <p className="ps-trace">{caption}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 4. Binary Heap Scene (Synced Tree + 0-Indexed Array)
// ---------------------------------------------------------------------------
export function HeapScene({
  task,
  stage,
  step,
  done,
  round,
  goal,
  description,
  onPick,
}: CommonSceneProps & { task: HeapExerciseData }) {
  const tracing = stage === 1;
  const graded = stage === 3 && done;
  const snapIdx = Math.min(
    task.snapshots.length - 1,
    graded ? task.snapshots.length - 1 : tracing ? step + Number(done) : 0,
  );
  const snap = task.snapshots[snapIdx];
  const values = snap.values;
  const active = tracing ? snap.active : graded ? -1 : 0;

  const caption =
    stage === 3 && !done
      ? 'Fresh min-heap · Submit every sift-down move from index 0.'
      : snap.caption;

  return (
    <section className="ps-scene" aria-label="Problem diagram">
      <div className="ps-bar">
        <strong>{goal}</strong>
        <span>
          {stage === 3 ? 'Solo' : 'Round'} {round}
        </span>
      </div>
      <p className="sr-only">{description}</p>
      <div className="ps-diagram ps-heap-diagram">
        <svg viewBox="0 0 400 192" aria-hidden="true">
          {values.map((_, i) => {
            if (!i) return null;
            const p = (i - 1) >> 1;
            const lit = p === active || i === active;
            return (
              <line
                key={i}
                x1={heapTreeLayout[p][0]}
                y1={heapTreeLayout[p][1]}
                x2={heapTreeLayout[i][0]}
                y2={heapTreeLayout[i][1]}
                className={lit ? 'visited' : ''}
              />
            );
          })}
        </svg>
        {values.map((v, i) => {
          const style = {
            left: heapTreeLayout[i][0] / 4 + '%',
            top: (heapTreeLayout[i][1] / 192) * 100 + '%',
          };
          const childSide = tracing && !done ? i - (2 * active + 1) : -1;
          const isClickable = childSide === 0 || childSide === 1;
          return isClickable ? (
            <button
              key={i}
              type="button"
              style={style}
              aria-label={`Swap with ${childSide === 0 ? 'left' : 'right'} child ${v}`}
              onClick={() => onPick(childSide)}
            >
              {v}
            </button>
          ) : (
            <span
              key={i}
              style={style}
              className={i === active ? 'now' : graded ? 'visited' : ''}
            >
              {v}
            </span>
          );
        })}
      </div>
      <div className="ps-slots ps-mini-slots" aria-label="Heap array">
        {values.map((v, i) => (
          <span key={i} className={i === active ? 'now' : ''}>
            {i}
            <b>{v}</b>
          </span>
        ))}
      </div>
      <p className="ps-trace">{caption}</p>
    </section>
  );
}
