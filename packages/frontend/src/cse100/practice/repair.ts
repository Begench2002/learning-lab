import type { Exercise, Topic } from './model';

type Edits = [number, number];
interface Field {
  label: string;
  options: string[];
}
interface Repair {
  title: string;
  prompt: string;
  fields: [Field, Field];
  hints: string[];
}

export const repairs: Record<Topic, Repair> = {
  tree: {
    title: 'Fix the next pointer',
    prompt: 'The loop already handles equality. Choose the next child for each comparison.',
    fields: [
      { label: 'If smaller', options: ['p->left', 'p->right'] },
      { label: 'If larger', options: ['p->left', 'p->right'] },
    ],
    hints: [
      'Try a key just above an internal node.',
      'The two outcomes should search different subtrees.',
      'Choose left for smaller keys and right for larger keys.',
    ],
  },
  hash: {
    title: 'Keep the probe chain intact',
    prompt:
      'A match returns true above these lines. The loop is capped at one full cycle. When should it stop, and where should it probe next?',
    fields: [
      { label: 'Stop condition', options: ['empty || deleted', 'empty'] },
      { label: 'Next index', options: ['i + 1', '(i + 1) % size'] },
    ],
    hints: [
      'Which slot means no insertion passed this point?',
      'A deletion preserves the chain. Wrap after the last slot.',
      'Stop only at empty. Use (i + 1) % size to stay in bounds.',
    ],
  },
  graph: {
    title: 'Repair the distance update',
    prompt:
      'From settled stop u, consider neighbor v with edge time w. Choose the proposed time and when to store it.',
    fields: [
      { label: 'Candidate time', options: ['w', 'dist[u] + w', 'dist[u]'] },
      { label: 'Comparison', options: ['>', '<'] },
    ],
    hints: [
      'What time have you already spent reaching u?',
      'Keep the faster route to v.',
      'Add dist[u] and w, then update only if the result is less than dist[v].',
    ],
  },
};

// Simulate the selected operations, including wrong turns. No learner text runs as code.
function simulate(task: Exercise, [a, b]: Edits): string[] {
  if (task.topic === 'tree') {
    const nodes = task.nodes;
    const keys = new Set(nodes.flatMap((n) => (n === null ? [] : [n, n - 1, n + 1])));
    return [...keys].map((key) => {
      const moves: string[] = [];
      let firstError = '';
      for (let i = 0; nodes[i] != null; ) {
        const v = nodes[i]!;
        if (key === v) {
          moves.push(v + ' found');
          break;
        }
        const dir = key < v ? a : b;
        moves.push(v + (dir === 0 ? ' left' : ' right'));
        const expected = Number(key > v);
        if (dir !== expected && !firstError)
          firstError = `At ${v} the correct edge is ${expected ? 'right' : 'left'}.`;
        i = 2 * i + 1 + dir;
      }
      return firstError ? `Find ${key}. You took ${moves.join(' → ')}. ${firstError}` : '';
    });
  }
  if (task.topic === 'hash') {
    const cells = task.slots,
      m = cells.length;
    const present = cells.filter((x): x is number => typeof x === 'number');
    const missing = Array.from({ length: m }, (_, i) => 15 * m + i);
    return [...present, ...missing].map((key) => {
      let i = key % m;
      for (let visited = 0; visited < m; visited++) {
        if (i >= m) return `Find ${key}. Index ${i} is outside a ${m}-slot table. Wrap to 0.`;
        if (cells[i] === key || cells[i] === null) break;
        if (cells[i] === '×' && a === 0)
          return `Find ${key}. You stopped on a deletion at ${i}. Continue to ${(i + 1) % m}.`;
        i = b === 1 ? (i + 1) % m : i + 1;
      }
      return '';
    });
  }
  const updates = [
    [0, 6, 9],
    [2, 1, 6],
    [3, 3, 10],
    [3, 8, 5],
    [5, 2, 7],
    [1, 0, 3],
  ];
  return updates.map(([d, w, old]) => {
    const next = [w, d + w, d][a];
    const result = (b === 0 ? next > old : next < old) ? next : old;
    const expected = Math.min(old, d + w);
    return result === expected
      ? ''
      : `Time to u is ${d}, edge time is ${w}, previous time to v is ${old}. Your update gives ${result}. The best time is ${expected}.`;
  });
}

export function checkRepair(task: Exercise, choices: Edits) {
  const results = simulate(task, choices);
  return {
    total: results.length,
    passed: results.filter((r) => !r).length,
    failure: results.find(Boolean),
  };
}
