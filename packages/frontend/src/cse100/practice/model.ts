import {
  buildAvl,
  buildHeap,
  buildHuffman,
  buildUnionFind,
  type AdvancedExercise,
} from './advancedModels';

export const topics = ['tree', 'hash', 'graph', 'avl', 'huffman', 'unionfind', 'heap'] as const;
export type Topic = (typeof topics)[number];
export const labels: Record<Topic, string> = {
  tree: 'Tree search',
  hash: 'Hash tables',
  graph: 'Shortest paths',
  avl: 'AVL rotations',
  huffman: 'Huffman coding',
  unionfind: 'Union-Find',
  heap: 'Binary heap',
};
export const stops = ['S', 'A', 'B', 'T'];
export type Edge = [from: number, to: number, minutes: number];
export type Slot = number | '×' | null;
export interface Question {
  title: string;
  prompt: string;
  choices: string[];
  answer: number;
  hints: [string, string];
  why: string;
}
export interface Step extends Question {
  // The visual location, the guided answer and the independent trace may differ.
  at: number;
  token: string;
  before?: string;
  after?: string;
  soloWhy?: string;
}
interface Task {
  goal: string;
  description: string;
  quiz: Question;
  steps: Step[];
  instructions: string;
  tokens: string[];
}
export type Exercise =
  | (Task &
      (
        | { topic: 'tree'; nodes: (number | null)[] }
        | { topic: 'hash'; slots: Slot[] }
        | { topic: 'graph'; edges: Edge[] }
      ))
  | AdvancedExercise;

const directions = ['Left', 'Right', 'Found'];
function tree(variant: number): Exercise {
  const root = variant ? 24 + variant * 3 : 18;
  const nodes: (number | null)[] = variant
    ? [root, root - 10, root + 10, root - 15, root - 5, root + 5, root + 15]
    : [18, 10, 26, 6, 14];
  const leaf = 3 + (variant % 4);
  if (variant) nodes[3 + ((variant + 1) % 4)] = null;
  const key = variant ? Number(nodes[leaf]) + ((variant % 3) - 1) * 2 : 13;
  const steps: Step[] = [];
  for (let i = 0; nodes[i] != null; ) {
    const value = nodes[i]!;
    const answer = key === value ? 2 : key < value ? 0 : 1;
    const child = 2 * i + 1 + answer;
    steps.push({
      at: i,
      answer,
      token: directions[answer],
      title: `At ${value}, which move searches for ${key}?`,
      prompt:
        'Choose a child or use the buttons. Include the last edge if the search ends at null.',
      choices: [
        `Left · ${nodes[2 * i + 1] ?? 'null'}`,
        `Right · ${nodes[2 * i + 2] ?? 'null'}`,
        'Found',
      ],
      hints: [
        `Compare ${key} with the current node, ${value}. Which values can you rule out?`,
        'Smaller keys go left and larger keys go right. Stop at equality.',
      ],
      why:
        answer === 2
          ? `${key} equals ${value}. The key is present.`
          : `${key} ${answer === 0 ? '<' : '>'} ${value}. Go ${directions[answer].toLowerCase()} to ${nodes[child] ?? 'null'}${nodes[child] == null ? ' to confirm a miss' : ''}.`,
    });
    if (answer === 2) break;
    i = child;
  }
  return {
    topic: 'tree',
    nodes,
    steps,
    goal: `Find ${key}`,
    description:
      `Find ${key}. Root ${root}. ` +
      nodes
        .slice(0, 3)
        .map(
          (v, i) =>
            `${v} has left ${nodes[2 * i + 1] ?? 'null'} and right ${nodes[2 * i + 2] ?? 'null'}.`,
        )
        .join(' '),
    quiz: {
      title: 'Which side can you skip?',
      prompt: `Find ${key} in this binary search tree. Compare it with the root, ${root}, and rule out one subtree.`,
      choices: ['The entire left subtree', 'The entire right subtree', 'Neither subtree'],
      answer: key < root ? 1 : 0,
      hints: [
        'Compare the target with the root.',
        'Every key on the left is smaller than the root. Every key on the right is larger.',
      ],
      why:
        key < root
          ? `${key} is below ${root}. Every key on the right is too large.`
          : `${key} is above ${root}. Every key on the left is too small.`,
    },
    tokens: directions,
    instructions: `Build the search for ${key} from the root. Include the move to null for a miss. If you reach the key, add Found.`,
  };
}

function hash(variant: number): Exercise {
  const size = 7 + (variant % 2);
  const start = variant ? size - 1 - (variant % 3) : 5;
  const first = start + size * (variant % 5);
  const slots: Slot[] = Array(size).fill(null);
  for (let i = 0; i < 4; i++) slots[(start + i) % size] = first + size * i;
  slots[(start + (variant ? variant % 3 : 1)) % size] = '×';
  const target = first + size * (variant ? (variant % 4 < 2 ? 3 : 5) : 2);
  const steps: Step[] = [];
  for (let j = 0; j < size; j++) {
    const at = (start + j) % size,
      value = slots[at];
    const answer = value === target ? 1 : value == null ? 2 : 0;
    steps.push({
      at,
      token: String(at),
      answer,
      title: `What do you do at slot ${at}?`,
      prompt: `Find ${target} using linear probing. Does this slot end the search?`,
      choices: ['Keep probing', 'Found', 'Absent'],
      hints: [
        `Is slot ${at} occupied, deleted or never used?`,
        'Skip a deletion. Stop on a match or a never-used slot. Wrap after the last slot.',
      ],
      why:
        answer === 1
          ? `Slot ${at} contains ${target}. The search succeeds.`
          : answer === 2
            ? `Slot ${at} was never used. The key is absent.`
            : (value === '×'
                ? 'A deletion can hide later collisions.'
                : `${value} differs from ${target}.`) + ` Check slot ${(at + 1) % size} next.`,
    });
    if (answer) break;
  }
  const options = [start, (start + 1) % size, (start + size - 1) % size].sort((a, b) => a - b);
  return {
    topic: 'hash',
    slots,
    steps,
    goal: `Find ${target} · mod ${size}`,
    description:
      `Find ${target} by linear probing with k mod ${size}. ` +
      slots.map((v, i) => `Slot ${i} is ${v === '×' ? 'deleted' : (v ?? 'empty')}.`).join(' '),
    quiz: {
      title: `Where does the search for ${target} start?`,
      prompt: `Compute the home slot with k mod ${size}, before looking at collisions.`,
      choices: options.map((x) => 'Slot ' + x),
      answer: options.indexOf(start),
      hints: [
        'Start from the key, even if you see it elsewhere.',
        'Use the remainder after dividing the key by the table size.',
      ],
      why: `${target} = ${Math.floor(target / size)} × ${size} + ${start}. Start at slot ${start}.`,
    },
    tokens: slots.map((_, i) => String(i)),
    instructions: `Tap each slot visited in order, starting at ${target} mod ${size}. Include the slot that ends the search.`,
  };
}

// The four edge patterns give four different settling orders with no ties.
// Scaling all five weights preserves the ordering and changes the travel times.
function graph(variant: number): Exercise {
  const patterns = [
    [6, 2, 1, 3, 8],
    [2, 6, 1, 8, 3],
    [7, 1, 5, 2, 1],
    [1, 7, 5, 1, 2],
  ];
  const weights = patterns[variant % 4].map((w) => w * (1 + Math.floor(variant / 4)));
  const edges: Edge[] = [
    [0, 1, weights[0]],
    [0, 2, weights[1]],
    [1, 2, weights[2]],
    [1, 3, weights[3]],
    [2, 3, weights[4]],
  ];
  const viaA = weights[0] + weights[3],
    viaB = weights[1] + weights[4];
  const dist = [0, Infinity, Infinity, Infinity],
    remaining = new Set([0, 1, 2, 3]);
  const times = () =>
    stops.map((stop, i) => stop + ' ' + (isFinite(dist[i]) ? dist[i] : '∞')).join(' · ');
  const steps: Step[] = [];
  while (remaining.size) {
    const choices = [...remaining];
    const u = choices.reduce((best, next) => (dist[next] < dist[best] ? next : best));
    const before = times(),
      changes: string[] = [];
    remaining.delete(u);
    for (const [from, to, w] of edges) {
      const v = from === u ? to : to === u ? from : -1;
      if (!remaining.has(v) || dist[u] + w >= dist[v]) continue;
      dist[v] = dist[u] + w;
      changes.push(`${stops[v]} becomes ${dist[v]}`);
    }
    steps.push({
      at: u,
      token: stops[u],
      before,
      after: times(),
      title: 'Which stop do you settle next?',
      prompt:
        'Run Dijkstra from S. Select an unsettled stop using the tentative times below the map.',
      choices: choices.map((i) => stops[i]),
      answer: choices.indexOf(u),
      hints: [
        'Which stops are still unsettled?',
        'Settle the stop with the smallest tentative total from S.',
      ],
      why: `Settle ${stops[u]} at ${dist[u]}. ${changes.length ? changes.join(', ') + '.' : 'No neighbor improves.'}`,
    });
  }
  return {
    topic: 'graph',
    edges,
    steps,
    goal: 'Start at S · travel minutes',
    description:
      'Undirected travel times from S. ' +
      edges.map(([u, v, w]) => `${stops[u]} to ${stops[v]} costs ${w}.`).join(' '),
    quiz: {
      title: 'Which route gets there sooner?',
      prompt:
        'Compare only the two shuttle routes below. Each edge shows minutes in either direction.',
      choices: ['S → A → T', 'S → B → T', 'Both take the same time'],
      answer: viaA === viaB ? 2 : viaA < viaB ? 0 : 1,
      hints: [
        'How many minutes does each leg take?',
        'Add both weights on each route. A third route may be faster.',
      ],
      why: `Via A takes ${viaA} minutes. Via B takes ${viaB}. Now consider the link between them.`,
    },
    tokens: stops,
    instructions:
      'Run Dijkstra from S. Select all four stops in the order their distances become final, including S.',
  };
}

export const exercise = (topic: Topic, variant = 0): Exercise =>
  ({
    tree,
    hash,
    graph,
    avl: buildAvl,
    huffman: buildHuffman,
    unionfind: buildUnionFind,
    heap: buildHeap,
  })[topic](variant);

export function freshCase(guided: Exercise, previous?: Exercise) {
  const signature = (task: Exercise) => task.steps.map((s) => s.token).join(',');
  const seen = new Set([signature(guided), previous && signature(previous)]);
  const candidates = Array.from({ length: 12 }, (_, i) => exercise(guided.topic, i + 1)).filter(
    (task) => !seen.has(signature(task)),
  );
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function gradeSolo(task: Exercise, tokens: string[]) {
  const expected = task.steps.map((s) => s.token);
  let index = 0;
  while (index < expected.length && expected[index] === tokens[index]) index++;
  const correct = index === tokens.length && index === expected.length;
  const why =
    index === expected.length
      ? 'All required steps are complete.'
      : task.topic === 'hash'
        ? index
          ? task.steps[index - 1].why
          : task.quiz.why
        : (task.steps[index].soloWhy ?? task.steps[index].why);
  return {
    correct,
    index,
    expected,
    feedback: correct
      ? 'Every move matches. Explain the rule aloud before trying another case.'
      : `Step ${index + 1} needed ${expected[index] ?? 'a stop'}. You entered ${tokens[index] ?? 'no move'}. ${why}`,
  };
}
