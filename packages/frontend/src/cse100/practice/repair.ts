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
  avl: {
    title: 'Fix the AVL rebalance branch',
    prompt:
      'Node p is left-heavy (bf < -1). Use its left child’s balance factor childBf to pick a single or double rotation.',
    fields: [
      { label: 'When childBf > 0 (bent LR)', options: ['rightRotate(p)', 'leftRightRotate(p)'] },
      { label: 'When childBf <= 0 (straight LL)', options: ['leftRotate(p)', 'rightRotate(p)'] },
    ],
    hints: [
      'If p is left-heavy (bf = -2) and p->left is right-heavy (childBf = +1), the path bends.',
      'A straight LL line needs one right rotation; a bent LR path needs left-right.',
      'Choose leftRightRotate(p) when childBf > 0 and rightRotate(p) otherwise.',
    ],
  },
  huffman: {
    title: 'Fix the Huffman min-heap and merge',
    prompt:
      'std::priority_queue puts the “largest” item on top by default. Fix the comparator for smallest frequency first and the merged node weight.',
    fields: [
      { label: 'Priority queue comparator', options: ['<', '>'] },
      { label: 'Merged weight operator', options: ['-', '+'] },
    ],
    hints: [
      'In C++ std::priority_queue, returning true means a has lower priority than b.',
      'Use > so smaller counts rise to the top, and add both children’s counts.',
      'Return a->count > b->count and compute left->count + right->count.',
    ],
  },
  unionfind: {
    title: 'Fix path compression and union-by-size',
    prompt:
      'parent[root] stores −size. Repair find(x) to compress the path and swap(ra, rb) so ra always holds the larger tree.',
    fields: [
      { label: 'Compressed parent assignment', options: ['parent[x]', 'find(parent[x])'] },
      { label: 'Swap condition for larger tree in ra', options: ['<', '>'] },
    ],
    hints: [
      'What should parent[x] be set to on the way back from recursion?',
      'A larger tree has a more negative value (e.g., -3 < -1). Swap when ra is less negative than rb.',
      'Assign parent[x] = find(parent[x]) and swap when parent[ra] > parent[rb].',
    ],
  },
  heap: {
    title: 'Fix min-heap sift-down',
    prompt:
      'Compare left and right children to find the smaller child, then swap down only if it violates the min-heap invariant.',
    fields: [
      { label: 'Pick smaller child', options: ['>', '<'] },
      { label: 'Swap with parent', options: ['>', '<'] },
    ],
    hints: [
      'In a min-heap, which child should move up if both are smaller than heap[i]?',
      'Choose right when heap[right] < heap[left], then swap when heap[small] < heap[i].',
      'Use < in both comparisons for a min-heap.',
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
  if (task.topic === 'avl') {
    const cases: Array<[number, string, string]> = [
      [1, 'leftRightRotate(p)', 'LR (bf = -2, childBf = +1)'],
      [0, 'rightRotate(p)', 'LL (bf = -2, childBf = 0)'],
      [-1, 'rightRotate(p)', 'LL (bf = -2, childBf = -1)'],
    ];
    return cases.map(([childBf, expected, desc]) => {
      const chosen =
        childBf > 0
          ? ['rightRotate(p)', 'leftRightRotate(p)'][a]
          : ['leftRotate(p)', 'rightRotate(p)'][b];
      return chosen === expected
        ? ''
        : `Case ${desc}. Your branch called ${chosen}, which leaves the tree unbalanced. Expected ${expected}.`;
    });
  }
  if (task.topic === 'huffman') {
    const pairs: Array<[number, number]> = [
      [2, 5],
      [3, 9],
      [4, 6],
      [1, 7],
    ];
    return pairs.map(([low, high]) => {
      // std::priority_queue pops the element that is NEVER "less" under comp(a, b)
      // If comp(low, high) is true, priority_queue puts high on top (wrong for min-heap).
      const compLowHigh = a === 0 ? low < high : low > high;
      if (compLowHigh) {
        return `Counts ${low} and ${high}. Your comparator put ${high} ahead of ${low} in std::priority_queue; min-heap needs a->count > b->count.`;
      }
      const sum = b === 0 ? low - high : low + high;
      if (sum !== low + high) {
        return `Merging ${low} and ${high} produced weight ${sum}. Expected ${low + high}.`;
      }
      return '';
    });
  }
  if (task.topic === 'unionfind') {
    const tests: Array<{ p: number[]; x: number; raSize: number; rbSize: number }> = [
      { p: [-3, 0, 1], x: 2, raSize: 1, rbSize: 3 },
      { p: [-4, 0, 1, 2], x: 3, raSize: 2, rbSize: 5 },
      { p: [-3, 0, 1], x: 2, raSize: 4, rbSize: 2 },
    ];
    return tests.map(({ p, x, raSize, rbSize }) => {
      // Simulate find(x)
      const arr = [...p];
      const find = (node: number): number => {
        if (arr[node] < 0) return node;
        const next = a === 0 ? arr[node] : find(arr[node]);
        arr[node] = next;
        return a === 0 ? find(arr[node]) : next;
      };
      const root = find(x);
      if (arr[x] !== root) {
        return `After find(${x}), parent[${x}] stayed ${arr[x]} instead of compressing directly to root ${root}.`;
      }
      // Simulate union-by-size swap
      let ra = -raSize,
        rb = -rbSize;
      const shouldSwap = b === 0 ? ra < rb : ra > rb;
      if (shouldSwap) [ra, rb] = [rb, ra];
      if (-ra < -rb) {
        return `Sizes ${raSize} (parent ${-raSize}) and ${rbSize} (parent ${-rbSize}). Your condition kept the smaller tree (-${-ra}) as parent instead of -${-rb}.`;
      }
      return '';
    });
  }
  if (task.topic === 'heap') {
    const cases: Array<[number, number, number]> = [
      [24, 14, 8], // right smaller
      [25, 7, 15], // left smaller
      [6, 12, 18], // already valid
      [15, 20, 10], // right smaller, left > parent
    ];
    return cases.map(([parentVal, leftVal, rightVal]) => {
      let smallVal = leftVal;
      if (a === 0 ? rightVal > leftVal : rightVal < leftVal) smallVal = rightVal;
      const didSwap = b === 0 ? smallVal > parentVal : smallVal < parentVal;
      const expectedMinChild = Math.min(leftVal, rightVal);
      const expectedSwap = expectedMinChild < parentVal;
      if (didSwap !== expectedSwap || (didSwap && smallVal !== expectedMinChild)) {
        return `Parent ${parentVal} with children (${leftVal}, ${rightVal}). Your code ${didSwap ? `swapped with ${smallVal}` : 'stopped'}. Min-heap should ${expectedSwap ? `swap with ${expectedMinChild}` : 'stop'}.`;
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
