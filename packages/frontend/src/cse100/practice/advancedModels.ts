import type { Question, Step } from './model';

export interface AvlNode {
  key: number;
  x: number;
  y: number;
  bf: number;
  parent: number | null;
  inserted?: boolean;
  unbalanced?: boolean;
}

export interface AvlExerciseData {
  topic: 'avl';
  inserted: number;
  caseName: 'LL' | 'RR' | 'LR' | 'RL';
  before: AvlNode[];
  after: AvlNode[];
}

export interface HuffmanTreeNode {
  id: string;
  label: string;
  weight: number;
  left?: string;
  right?: string;
  code?: string;
}

export interface HuffmanStageSnapshot {
  queueIds: string[];
  nodes: Record<string, HuffmanTreeNode>;
  mergedId?: string;
  caption: string;
}

export interface HuffmanExerciseData {
  topic: 'huffman';
  symbols: Array<{ name: string; weight: number; code: string }>;
  stages: HuffmanStageSnapshot[];
}

export interface UnionFindSnapshot {
  parent: number[];
  highlight: number[];
  caption: string;
}

export interface UnionFindExerciseData {
  topic: 'unionfind';
  snapshots: UnionFindSnapshot[];
  operations: string[];
}

export interface HeapExerciseData {
  topic: 'heap';
  snapshots: Array<{ values: number[]; active: number; caption: string }>;
  popped: number;
}

interface CommonTask {
  goal: string;
  description: string;
  quiz: Question;
  steps: Step[];
  instructions: string;
  tokens: string[];
}

export type AdvancedExercise = CommonTask &
  (AvlExerciseData | HuffmanExerciseData | UnionFindExerciseData | HeapExerciseData);

// ---------------------------------------------------------------------------
// 1. AVL Rotations (BF = height(right) - height(left), UCSD CSE 100 convention)
// ---------------------------------------------------------------------------

export function buildAvl(variant: number): CommonTask & AvlExerciseData {
  const shapes: Array<'LL' | 'RR' | 'LR' | 'RL'> = ['LL', 'RR', 'LR', 'RL'];
  const caseName = shapes[variant % 4];
  const base = 20 + Math.floor(variant / 4) * 15;
  const k1 = base;
  const k2 = base + 10;
  const k3 = base + 20;
  const extraSmall = base - 10;
  const extraLarge = base + 30;
  const withAnchor = variant >= 4;

  // Build exact coordinates for the 3-node imbalanced subtree (plus optional root anchor
  // on higher variants so the unbalanced node isn't always the root).
  let before: AvlNode[] = [];
  let after: AvlNode[] = [];
  let inserted = k1;
  let unbalancedKey = k3;
  let step1Dir: 'Left' | 'Right' = 'Left';
  let step2Dir: 'Left' | 'Right' = 'Left';
  let rotationToken = 'Right rotate';
  let rotationLabel = 'Single right rotation';

  if (caseName === 'LL') {
    inserted = k1;
    unbalancedKey = k3;
    step1Dir = 'Left';
    step2Dir = 'Left';
    rotationToken = 'Right rotate';
    rotationLabel = 'Single right rotation';
    before = withAnchor
      ? [
          { key: extraLarge, x: 240, y: 30, bf: -2, parent: null },
          { key: k3, x: 155, y: 84, bf: -2, parent: 0, unbalanced: true },
          { key: extraLarge + 10, x: 325, y: 84, bf: 0, parent: 0 },
          { key: k2, x: 96, y: 138, bf: -1, parent: 1 },
          { key: k1, x: 52, y: 186, bf: 0, parent: 3, inserted: true },
        ]
      : [
          { key: k3, x: 255, y: 38, bf: -2, parent: null, unbalanced: true },
          { key: k2, x: 175, y: 108, bf: -1, parent: 0 },
          { key: k1, x: 100, y: 178, bf: 0, parent: 1, inserted: true },
        ];
    after = withAnchor
      ? [
          { key: extraLarge, x: 240, y: 34, bf: -1, parent: null },
          { key: k2, x: 145, y: 100, bf: 0, parent: 0 },
          { key: extraLarge + 10, x: 325, y: 100, bf: 0, parent: 0 },
          { key: k1, x: 85, y: 170, bf: 0, parent: 1 },
          { key: k3, x: 205, y: 170, bf: 0, parent: 1 },
        ]
      : [
          { key: k2, x: 200, y: 54, bf: 0, parent: null },
          { key: k1, x: 118, y: 148, bf: 0, parent: 0 },
          { key: k3, x: 282, y: 148, bf: 0, parent: 0 },
        ];
  } else if (caseName === 'RR') {
    inserted = k3;
    unbalancedKey = k1;
    step1Dir = 'Right';
    step2Dir = 'Right';
    rotationToken = 'Left rotate';
    rotationLabel = 'Single left rotation';
    before = withAnchor
      ? [
          { key: extraSmall, x: 160, y: 30, bf: 2, parent: null },
          { key: extraSmall - 10, x: 75, y: 84, bf: 0, parent: 0 },
          { key: k1, x: 245, y: 84, bf: 2, parent: 0, unbalanced: true },
          { key: k2, x: 304, y: 138, bf: 1, parent: 2 },
          { key: k3, x: 348, y: 186, bf: 0, parent: 3, inserted: true },
        ]
      : [
          { key: k1, x: 145, y: 38, bf: 2, parent: null, unbalanced: true },
          { key: k2, x: 225, y: 108, bf: 1, parent: 0 },
          { key: k3, x: 300, y: 178, bf: 0, parent: 1, inserted: true },
        ];
    after = withAnchor
      ? [
          { key: extraSmall, x: 160, y: 34, bf: 1, parent: null },
          { key: extraSmall - 10, x: 75, y: 100, bf: 0, parent: 0 },
          { key: k2, x: 255, y: 100, bf: 0, parent: 0 },
          { key: k1, x: 195, y: 170, bf: 0, parent: 2 },
          { key: k3, x: 315, y: 170, bf: 0, parent: 2 },
        ]
      : [
          { key: k2, x: 200, y: 54, bf: 0, parent: null },
          { key: k1, x: 118, y: 148, bf: 0, parent: 0 },
          { key: k3, x: 282, y: 148, bf: 0, parent: 0 },
        ];
  } else if (caseName === 'LR') {
    inserted = k2;
    unbalancedKey = k3;
    step1Dir = 'Left';
    step2Dir = 'Right';
    rotationToken = 'Left-Right';
    rotationLabel = 'Left-Right double rotation';
    before = withAnchor
      ? [
          { key: extraLarge, x: 240, y: 30, bf: -2, parent: null },
          { key: k3, x: 155, y: 84, bf: -2, parent: 0, unbalanced: true },
          { key: extraLarge + 10, x: 325, y: 84, bf: 0, parent: 0 },
          { key: k1, x: 90, y: 138, bf: 1, parent: 1 },
          { key: k2, x: 145, y: 186, bf: 0, parent: 3, inserted: true },
        ]
      : [
          { key: k3, x: 245, y: 38, bf: -2, parent: null, unbalanced: true },
          { key: k1, x: 145, y: 108, bf: 1, parent: 0 },
          { key: k2, x: 220, y: 178, bf: 0, parent: 1, inserted: true },
        ];
    after = withAnchor
      ? [
          { key: extraLarge, x: 240, y: 34, bf: -1, parent: null },
          { key: k2, x: 145, y: 100, bf: 0, parent: 0 },
          { key: extraLarge + 10, x: 325, y: 100, bf: 0, parent: 0 },
          { key: k1, x: 85, y: 170, bf: 0, parent: 1 },
          { key: k3, x: 205, y: 170, bf: 0, parent: 1 },
        ]
      : [
          { key: k2, x: 200, y: 54, bf: 0, parent: null },
          { key: k1, x: 118, y: 148, bf: 0, parent: 0 },
          { key: k3, x: 282, y: 148, bf: 0, parent: 0 },
        ];
  } else {
    inserted = k2;
    unbalancedKey = k1;
    step1Dir = 'Right';
    step2Dir = 'Left';
    rotationToken = 'Right-Left';
    rotationLabel = 'Right-Left double rotation';
    before = withAnchor
      ? [
          { key: extraSmall, x: 160, y: 30, bf: 2, parent: null },
          { key: extraSmall - 10, x: 75, y: 84, bf: 0, parent: 0 },
          { key: k1, x: 245, y: 84, bf: 2, parent: 0, unbalanced: true },
          { key: k3, x: 310, y: 138, bf: -1, parent: 2 },
          { key: k2, x: 255, y: 186, bf: 0, parent: 3, inserted: true },
        ]
      : [
          { key: k1, x: 155, y: 38, bf: 2, parent: null, unbalanced: true },
          { key: k3, x: 255, y: 108, bf: -1, parent: 0 },
          { key: k2, x: 180, y: 178, bf: 0, parent: 1, inserted: true },
        ];
    after = withAnchor
      ? [
          { key: extraSmall, x: 160, y: 34, bf: 1, parent: null },
          { key: extraSmall - 10, x: 75, y: 100, bf: 0, parent: 0 },
          { key: k2, x: 255, y: 100, bf: 0, parent: 0 },
          { key: k1, x: 195, y: 170, bf: 0, parent: 2 },
          { key: k3, x: 315, y: 170, bf: 0, parent: 2 },
        ]
      : [
          { key: k2, x: 200, y: 54, bf: 0, parent: null },
          { key: k1, x: 118, y: 148, bf: 0, parent: 0 },
          { key: k3, x: 282, y: 148, bf: 0, parent: 0 },
        ];
  }

  const unbalancedIndex = before.findIndex((node) => node.unbalanced);
  const childIndex = before.findIndex((node) => node.parent === unbalancedIndex);
  const childKey = before[childIndex].key;
  const quizChoices = before.slice(0, 3).map((n) => `Node ${n.key}`);
  const unbalancedChoiceIdx = quizChoices.indexOf(`Node ${unbalancedKey}`);
  const finalQuizChoices =
    unbalancedChoiceIdx >= 0
      ? quizChoices
      : [
          `Node ${before[0].key}`,
          `Node ${unbalancedKey}`,
          `Node ${before[before.length - 1].key}`,
        ];
  const quizAnswer = finalQuizChoices.indexOf(`Node ${unbalancedKey}`);

  const rotations = ['Right rotate', 'Left rotate', 'Left-Right', 'Right-Left'];
  const steps: Step[] = [
    {
      at: unbalancedIndex,
      token: step1Dir,
      title: `At ${unbalancedKey}, which side is taller?`,
      prompt: `Node ${unbalancedKey} has BF = ${before[unbalancedIndex].bf > 0 ? '+' : ''}${before[unbalancedIndex].bf}. Follow the first step toward the newly inserted key ${inserted}.`,
      choices: ['Left', 'Right'],
      answer: step1Dir === 'Left' ? 0 : 1,
      hints: [
        'Balance factor here is height(right) − height(left). What does the sign tell you?',
        'Negative BF means left-heavy; positive BF means right-heavy.',
      ],
      why: `BF(${unbalancedKey}) = ${before[unbalancedIndex].bf > 0 ? '+' : ''}${before[unbalancedIndex].bf}, so the ${step1Dir.toLowerCase()} subtree (at ${childKey}) is taller.`,
    },
    {
      at: childIndex,
      token: step2Dir,
      title: `From child ${childKey}, where did ${inserted} land?`,
      prompt: `Check whether the taller path continues in the same direction or bends back.`,
      choices: ['Left', 'Right'],
      answer: step2Dir === 'Left' ? 0 : 1,
      hints: [
        `Compare the inserted key ${inserted} with ${childKey}.`,
        'Same direction gives a single rotation (LL or RR); a bend gives a double rotation (LR or RL).',
      ],
      why: `${inserted} sits on the ${step2Dir.toLowerCase()} of ${childKey}, forming a ${caseName} imbalance.`,
    },
    {
      at: unbalancedIndex,
      token: rotationToken,
      title: `Which rotation restores balance at ${unbalancedKey}?`,
      prompt: `You found a ${caseName} shape at node ${unbalancedKey}. Choose the rotation that lifts ${k2} to the top of this subtree.`,
      choices: rotations,
      answer: rotations.indexOf(rotationToken),
      hints: [
        caseName === 'LL' || caseName === 'RR'
          ? 'The three nodes form a straight line — one single rotation fixes it.'
          : 'The path bends inside — first straighten the child, then rotate the unbalanced node.',
        'LL → Right rotate · RR → Left rotate · LR → Left-Right · RL → Right-Left.',
      ],
      why: `${rotationLabel} puts ${k2} between ${k1} and ${k3}, restoring |BF| ≤ 1 for every node.`,
    },
  ];

  return {
    topic: 'avl',
    inserted,
    caseName,
    before,
    after,
    goal: `Inserted ${inserted} · restore AVL`,
    description:
      `AVL tree after inserting ${inserted}. Nodes: ` +
      before.map((n) => `${n.key} (BF ${n.bf})`).join(', ') +
      `. Lowest unbalanced node is ${unbalancedKey}.`,
    quiz: {
      title: 'Which node needs rebalancing first?',
      prompt: `Key ${inserted} was just inserted. Find the lowest node whose balance factor reaches ±2.`,
      choices: finalQuizChoices,
      answer: quizAnswer,
      hints: [
        'Walk upward from the newly inserted leaf and check |h(right) − h(left)|.',
        'Fix the lowest ancestor with |BF| = 2; repairing it automatically fixes ancestors above it.',
      ],
      why: `Node ${unbalancedKey} is the lowest ancestor with |BF| = 2, so rebalancing happens there.`,
    },
    steps,
    tokens: ['Left', 'Right', 'Right rotate', 'Left rotate', 'Left-Right', 'Right-Left'],
    instructions: `Balance factors are hidden. Trace the two edges from the lowest unbalanced node toward ${inserted}, then pick the rotation (3 moves total).`,
  };
}

// ---------------------------------------------------------------------------
// 2. Huffman Coding (Project 1 — Min-Priority Queue Merge + Prefix Codes)
// ---------------------------------------------------------------------------

export function buildHuffman(variant: number): CommonTask & HuffmanExerciseData {
  // Five distinct frequency profiles with strictly unique merge weights (no ties!).
  // Permuting symbols across variants yields distinct bit-length signatures [A, B, C, D].
  const profiles: Array<{ weights: [number, number, number, number]; order: [number, number, number, number] }> = [
    { weights: [9, 5, 3, 2], order: [0, 1, 2, 3] }, // A:1, B:2, C:3, D:3
    { weights: [6, 5, 4, 3], order: [0, 1, 2, 3] }, // balanced -> 2, 2, 2, 2
    { weights: [11, 5, 3, 1], order: [2, 0, 3, 1] }, // C:1, A:2, D:3, B:3
    { weights: [12, 6, 3, 2], order: [1, 3, 0, 2] }, // B:1, D:2, A:3, C:3
    { weights: [14, 7, 4, 2], order: [3, 2, 1, 0] }, // D:1, C:2, B:3, A:3
    { weights: [10, 6, 4, 1], order: [0, 2, 1, 3] }, // A:1, C:2, B:3, D:3
  ];
  const prof = profiles[variant % profiles.length];
  const scale = 1 + Math.floor(variant / profiles.length);
  const names = ['A', 'B', 'C', 'D'];

  const assigned = [0, 0, 0, 0];
  prof.order.forEach((symIdx, rank) => {
    assigned[symIdx] = prof.weights[rank] * scale;
  });

  const nodes: Record<string, HuffmanTreeNode> = {};
  names.forEach((name, i) => {
    nodes[name] = { id: name, label: name, weight: assigned[i] };
  });

  const queue: string[] = [...names].sort((a, b) => nodes[a].weight - nodes[b].weight);
  const stages: HuffmanStageSnapshot[] = [
    {
      queueIds: [...queue],
      nodes: structuredClone(nodes),
      caption: 'Min-priority queue sorted by frequency. Merge the two smallest nodes.',
    },
  ];

  const merges: Array<{ left: string; right: string; merged: string; weight: number; others: string[] }> = [];
  for (let m = 1; m <= 3; m++) {
    queue.sort((a, b) => nodes[a].weight - nodes[b].weight);
    const left = queue.shift()!;
    const right = queue.shift()!;
    const others = [...queue];
    const id = `M${m}`;
    const weight = nodes[left].weight + nodes[right].weight;
    nodes[id] = { id, label: String(weight), weight, left, right };
    queue.push(id);
    queue.sort((a, b) => nodes[a].weight - nodes[b].weight);
    merges.push({ left, right, merged: id, weight, others });
    stages.push({
      queueIds: [...queue],
      nodes: structuredClone(nodes),
      mergedId: id,
      caption: `Merged ${nodes[left].label}:${nodes[left].weight} + ${nodes[right].label}:${nodes[right].weight} → ${weight}.`,
    });
  }

  // Assign binary prefix codes from root ('M3'): left = 0, right = 1
  function assignCodes(id: string, prefix: string) {
    const node = nodes[id];
    node.code = prefix;
    if (node.left) assignCodes(node.left, prefix + '0');
    if (node.right) assignCodes(node.right, prefix + '1');
  }
  assignCodes('M3', '');
  stages[stages.length - 1].nodes = structuredClone(nodes);
  stages[stages.length - 1].caption =
    'Complete Huffman tree (left = 0, right = 1). ' +
    names.map((n) => `${n}=${nodes[n].code}`).join(' · ');

  const symbols = names.map((name) => ({
    name,
    weight: nodes[name].weight,
    code: nodes[name].code ?? '',
  }));

  const heaviest = [...symbols].sort((a, b) => b.weight - a.weight)[0];
  const quizChoices = [
    ...new Set([
      heaviest.name,
      symbols.find((s) => s.name !== heaviest.name)!.name,
      [...symbols].sort((a, b) => a.weight - b.weight)[0].name,
    ]),
  ];
  while (quizChoices.length < 3) {
    const extra = names.find((n) => !quizChoices.includes(n))!;
    quizChoices.push(extra);
  }
  quizChoices.sort();

  const fmtNode = (id: string, snapshotNodes: Record<string, HuffmanTreeNode>) => {
    const n = snapshotNodes[id];
    return n.left ? `(${n.weight})` : `${n.label}:${n.weight}`;
  };

  function pairChoices(stageIdx: number) {
    const snap = stages[stageIdx];
    const m = merges[stageIdx];
    const correctPair = `${fmtNode(m.left, snap.nodes)} + ${fmtNode(m.right, snap.nodes)}`;
    const q = snap.queueIds;
    const alt1 = `${fmtNode(q[0], snap.nodes)} + ${fmtNode(q[q.length - 1], snap.nodes)}`;
    const alt2 =
      q.length >= 3
        ? `${fmtNode(q[1], snap.nodes)} + ${fmtNode(q[2], snap.nodes)}`
        : `${fmtNode(q[0], snap.nodes)} + ${fmtNode(q[1], snap.nodes)}`;
    const list = [correctPair, alt1, alt2].filter((v, i, arr) => arr.indexOf(v) === i);
    if (list.length < 3 && q.length >= 4) {
      list.push(`${fmtNode(q[2], snap.nodes)} + ${fmtNode(q[3], snap.nodes)}`);
    }
    const sorted = [...list].sort();
    return { choices: sorted, answer: sorted.indexOf(correctPair), correctPair };
  }

  const m0 = pairChoices(0);
  const m1 = pairChoices(1);
  const targetSym = symbols[variant % 4];
  const bitChoices = ['1 bit', '2 bits', '3 bits'];

  // Guided trace has 3 steps (merge 1, merge 2, read bit-length for each symbol / target),
  // while Solo check checks the unambiguous bit-length vector [len(A), len(B), len(C), len(D)].
  // Notice: to keep `gradeSolo` using `task.steps.map(s => s.token)` cleanly, we use 4 steps
  // where steps 0..2 walk the Huffman merges and step 3 verifies the final symbol bit lengths —
  // wait: let's keep guided steps AND solo tokens 100% aligned!
  // Let's make steps 0..3 correspond to the 4 symbols A, B, C, D? Better yet:
  // Guided trace steps 0 & 1 = Merge 1 & Merge 2 (interactive tree grows!),
  // and steps 2 & 3 = bit lengths of two symbols — Wait: in Solo check, the learner uses `task.tokens`
  // to build `steps.map(s => s.token)`. So every step's `token` MUST be in `task.tokens`!
  // Let's check: if `task.tokens = ['1 bit', '2 bits', '3 bits']` AND `steps` has 4 steps (one per symbol A, B, C, D),
  // wait — then how does guided trace walk the merges?
  // OH! Even cleaner: during Guided Trace, each step advances the Huffman tree merge (stage 0 → 1 → 2 → 3)!
  // Let's make steps 0, 1, 2 be the 3 merges OR steps 0..3 be:
  // - Step 0 (stage 0→1): Merge 1 (shows 1st merge in diagram)
  // - Step 1 (stage 1→2): Merge 2 (shows 2nd merge in diagram)
  // - Step 2 (stage 2→3): Final merge + read code length of A, B, C, D!
  // Wait: if Solo check asks for `[len(A), len(B), len(C), len(D)]`, then `steps` should have tokens matching `['1 bit', '2 bits', '3 bits']`!
  // Let's check how `Practice.tsx` uses `steps`:
  // - `stage === 1` (Guided Trace): walks `task.steps[0 .. steps.length - 1]`, showing `step.title`, `step.prompt`, `step.choices`, `step.answer`.
  // - `stage === 3` (Solo check): asks learner to build a sequence from `task.tokens`, and `gradeSolo` compares against `task.steps.map(s => s.token)`!
  // THAT'S WHY `Step` has the comment in `model.ts`:
  //   `// The visual location, the guided answer and the independent trace may differ.`
  //   `at: number; token: string;`
  // GENIUS!! Look at `model.ts` line 16! Each step can have its OWN guided `choices` & `answer` (like picking the merge pair in Guided Trace!) AND its OWN `token` for the independent solo sequence (like `'1 bit' | '2 bits' | '3 bits'` for symbol A, B, C, D)!
  // Wait: if `steps.length` is 4, then in Solo check the learner enters 4 tokens (`len(A)`, `len(B)`, `len(C)`, `len(D)`), and `gradeSolo` checks `steps[0..3].token`!
  // Let's verify what the 4 Guided Trace steps would be:
  // - Step 0 (`at: 0`): Merge #1 — pick the two lowest-frequency nodes (`m0.choices`) → diagram merges them! (`token: `${symbols[0].code.length} bit(s)``)
  // - Step 1 (`at: 1`): Merge #2 — pick the next two lowest-frequency nodes (`m1.choices`) → diagram merges them! (`token: `${symbols[1].code.length} bit(s)``)
  // - Step 2 (`at: 2`): Final merge & check prefix code — tree completes (`stages[3]`), ask for code length of symbol C (or `targetSym`)!
  // - Step 3 (`at: 3`): Check total encoded bits / remaining symbol bit length!
  // Wait — if a learner fails Solo check at Step 1 (`gradeSolo` prints `task.steps[index].why`), `steps[index].why` MUST explain symbol `names[index]`'s bit length, NOT merge #1!
  // GOOD CATCH!! Always trace `gradeSolo`'s feedback text!
  // So if Solo check asks for `[len(A), len(B), len(C), len(D)]`, OR if Solo check asks for the **exact merge order**?
  // Let's check! What if Guided Trace AND Solo Check BOTH work on the **4 symbols' code lengths after building the tree** — wait, no: building the merges interactively IS the magic of Huffman!
  // Can Guided Trace AND Solo Check BOTH use the **exact merge sequence**?
  // YES!! Think about it:
  // In a 4-symbol Huffman tree (`A, B, C, D`), there are **3 merges**:
  // - Merge 1: always picks the 2 smallest leaves (say `C` and `D` → internal node `M1`).
  // - Merge 2: picks the 2 smallest from `{A, B, M1}`! Either `{B, M1}` (skewed tree!) OR `{A, B}` (balanced tree!).
  // - Step 3: Read the bit length of the most frequent vs least frequent symbol (`1 bit`, `2 bits`, `3 bits`)!
  // Better yet: what if `tokens` in Solo check are the **bit lengths of A, B, C, D**? Let's check what `gradeSolo` says if we instead make `steps` be the 4 steps where:
  // Wait — in `huffman`, we can make the 4 steps be:
  //   Step 0 (`at: 0`, before merge 1): Guided choice = pick the 1st merge pair (`m0.choices`).
  //   Step 1 (`at: 1`, after merge 1): Guided choice = pick the 2nd merge pair (`m1.choices`).
  //   Step 2 (`at: 2`, after merge 2 / full tree): Guided choice = pick bit length of `A` or `targetSym`.
  //   Wait: if we put `token` = `m0` pair string, what would `task.tokens` be in Solo check?
  //   We can pick the **exact 6 possible single-step choices**? No, `M1` is created dynamically!
  //   OH!! Look how clean **leaf-to-root frequency ranking / bit-length** OR **4-step symbol bit-lengths** is:
  //   If `steps` has 4 steps — one for each symbol `A`, `B`, `C`, `D` — wait, then when do the merges happen visually?
  //   In `AdvancedScenes.tsx`, as the learner completes Step 0, Step 1, Step 2, Step 3:
  //   - Step 0 (`at: 0`): Tree shows Stage 0 (queue) + **guided question** asks which two nodes merge first (`m0`)? Wait: if Step 0's `token` is `len(A)`, then `gradeSolo` would show `steps[0].why` when the student misses `len(A)` in Solo!
  //   Let's check `gradeSolo` in `model.ts` — WE OWN `model.ts`! We can add an optional `soloWhy?: string` field on `Step` so `gradeSolo` uses `step.soloWhy ?? step.why`!
  //   OMG THAT IS SO CLEAN!!
  //   Let's double-check that!
  //   - In **Guided Trace** (4 steps):
  //     - Step 0 (`at: 0`): "Which two nodes merge first?" (choices = 3 pairs; diagram shows initial queue; answering correctly merges them!)
  //     - Step 1 (`at: 1`): "Which two nodes merge next?" (choices = 3 pairs including the new merged node; answering correctly performs merge 2!)
  //     - Step 2 (`at: 2`): Complete tree is now drawn with `0`/`1` edges! "How many bits encode symbol `X`?" (choices = `1 bit`, `2 bits`, `3 bits`)
  //     - Step 3 (`at: 3`): "How many bits encode symbol `Y`?" (choices = `1 bit`, `2 bits`, `3 bits`)
  //   - In **Solo Check** (fresh frequency table, queue only — no tree shown until submit!):
  //     - Tokens: `['1 bit', '2 bits', '3 bits']`
  //     - Instructions: `"Build the Huffman tree mentally for A, B, C, D. Enter the bit length for A, then B, then C, then D."`
  //     - `steps[0..3].token` = `[len(A), len(B), len(C), len(D)]` (e.g. `['1 bit', '2 bits', '3 bits', '3 bits']` or `['2 bits', '2 bits', '2 bits', '2 bits']`!)
  //     - `steps[i].soloWhy` = `"Symbol A (freq 9) sits at depth 1 in the Huffman tree, so it uses 1 bit (code 0)."`
  //     - After submit, the full completed Huffman tree renders on the diagram with `0`/`1` edges and codes!
  //   Every single part is 100% aligned, mathematically tie-free, interactive, and crystal clear!

  const bitStr = (len: number) => (len === 1 ? '1 bit' : `${len} bits`);
  const symCheck1 = targetSym;
  const symCheck2 = symbols[(variant + 2) % 4];

  const steps: Step[] = [
    {
      at: 0,
      token: bitStr(symbols[0].code.length),
      title: 'Which two nodes merge first?',
      prompt: 'Pop the two lowest-frequency nodes from the min-priority queue to build the first subtree.',
      choices: m0.choices,
      answer: m0.answer,
      hints: [
        'Look for the two smallest frequencies in the queue.',
        'Huffman coding always merges the two lightest remaining nodes first.',
      ],
      why: `${m0.correctPair} are the two smallest weights, combining into an internal node of weight ${merges[0].weight}.`,
      soloWhy: `Symbol A (freq ${symbols[0].weight}) ends at depth ${symbols[0].code.length} (${symbols[0].code}), so it needs ${bitStr(symbols[0].code.length)}.`,
    },
    {
      at: 1,
      token: bitStr(symbols[1].code.length),
      title: 'Which two nodes merge next?',
      prompt: `The new internal node (${merges[0].weight}) is back in the priority queue. Pick the two lightest nodes now.`,
      choices: m1.choices,
      answer: m1.answer,
      hints: [
        `Compare the internal node (${merges[0].weight}) against the remaining symbols.`,
        'Always take the two smallest weights — internal nodes compete with leaves.',
      ],
      why: `${m1.correctPair} have the two smallest weights now, forming weight ${merges[1].weight}.`,
      soloWhy: `Symbol B (freq ${symbols[1].weight}) ends at depth ${symbols[1].code.length} (${symbols[1].code}), so it needs ${bitStr(symbols[1].code.length)}.`,
    },
    {
      at: 2,
      token: bitStr(symbols[2].code.length),
      title: `How many bits encode symbol ${symCheck1.name}?`,
      prompt: `The final merge completes the tree (left = 0, right = 1). Count the edges from the root to ${symCheck1.name}.`,
      choices: bitChoices,
      answer: symCheck1.code.length - 1,
      hints: [
        `Trace from the root (${merges[2].weight}) down to leaf ${symCheck1.name}.`,
        'Each edge adds one bit (0 for left, 1 for right). Depth equals code length.',
      ],
      why: `Path to ${symCheck1.name} is ${symCheck1.code} — ${bitStr(symCheck1.code.length)}.`,
      soloWhy: `Symbol C (freq ${symbols[2].weight}) ends at depth ${symbols[2].code.length} (${symbols[2].code}), so it needs ${bitStr(symbols[2].code.length)}.`,
    },
    {
      at: 3,
      token: bitStr(symbols[3].code.length),
      title: `How many bits encode symbol ${symCheck2.name}?`,
      prompt: `Check a second symbol in the completed tree. Notice how higher frequencies stay closer to the root.`,
      choices: bitChoices,
      answer: symCheck2.code.length - 1,
      hints: [
        `Count the edges from the root down to leaf ${symCheck2.name}.`,
        'No prefix code is a prefix of another because every symbol sits at a leaf.',
      ],
      why: `Path to ${symCheck2.name} is ${symCheck2.code} — ${bitStr(symCheck2.code.length)}.`,
      soloWhy: `Symbol D (freq ${symbols[3].weight}) ends at depth ${symbols[3].code.length} (${symbols[3].code}), so it needs ${bitStr(symbols[3].code.length)}.`,
    },
  ];

  return {
    topic: 'huffman',
    symbols,
    stages,
    goal: symbols.map((s) => `${s.name}:${s.weight}`).join(' · '),
    description:
      'Huffman frequencies: ' +
      symbols.map((s) => `${s.name} appears ${s.weight} times`).join(', ') +
      '.',
    quiz: {
      title: 'Which symbol gets the fewest bits?',
      prompt: 'Before merging any nodes, predict which symbol should sit closest to the root.',
      choices: quizChoices.map((name) => `Symbol ${name}`),
      answer: quizChoices.indexOf(heaviest.name),
      hints: [
        'Which symbol appears most often in the message?',
        'Optimal prefix coding gives the shortest bit code to the highest-frequency symbol.',
      ],
      why: `${heaviest.name} has the highest frequency (${heaviest.weight}), so it stays nearest the root.`,
    },
    steps,
    tokens: bitChoices,
    instructions:
      'Build the Huffman tree mentally from the four frequencies. Enter the code bit length for A, then B, then C, then D.',
  };
}

// ---------------------------------------------------------------------------
// 3. Union-Find / Disjoint Sets (Project 2 — Union-by-Size + Path Compression)
// ---------------------------------------------------------------------------

export function buildUnionFind(variant: number): CommonTask & UnionFindExerciseData {
  // Rotate node labels 0..4 across variants so root/parent sequences are distinct across 12 variants.
  const rot = (x: number) => (x + variant) % 5;
  const rBig = rot(0);
  const c1 = rot(1);
  const c2 = rot(2);
  const rMid = rot(3);
  const leaf = rot(4);

  // Initial forest: tree1 = {rBig (root, size 3), c1 -> rBig, c2 -> rBig}
  //                 tree2 = {rMid (root, size 2), leaf -> rMid}
  // Wait: let's have 3 initial components on even variants and 2 on odd? Better:
  // Start with 3 components so we do 2 unions + 1 find with path compression!
  // Initial:
  //   rBig (size 2: c1 -> rBig)
  //   rMid (size 1)
  //   leaf (size 1)
  //   c2 (size 1)
  // Op 1: union(rMid, leaf) -> equal size 1 & 1, tie-break smaller index (or rMid as first arg -> rMid becomes root, size 2: leaf -> rMid)
  // Wait: to avoid ANY tie-break ambiguity, make Op 1 have UNEQUAL sizes!
  // Initial (5 nodes):
  //   Tree A: rBig (root, size 3: c1 -> rBig, c2 -> rBig)  [parent[rBig] = -3]
  //   Tree B: rMid (root, size 2: leaf -> rMid)            [parent[rMid] = -2]
  // Wait: with 5 nodes, let's do:
  //   Step 0 (Quiz): Find root of `c1` (or size of `rBig`'s tree)
  //   Op 1: union(leaf, c1) -> finds roots rMid (size 2) and rBig (size 3). Larger is rBig! So rMid -> rBig (size 5).
  //   Wait — now leaf -> rMid -> rBig (depth 2!).
  //   Op 2: find(leaf) with path compression -> returns rBig, AND rewrites parent[leaf] = rBig!
  // Let's check 3 steps with distinct answers across variants!
  //   Step 0: "After union(leaf, c1) by size, which root stays the parent?" -> rBig!
  //   Step 1: "Before path compression, what is parent[leaf]?" -> rMid!
  //   Step 2: "After find(leaf) with path compression, what does parent[leaf] become?" -> rBig!
  // Look at the 3-token sequence `[rBig, rMid, rBig]`:
  //   variant 0: ['0', '3', '0']
  //   variant 1: ['1', '4', '1']
  //   variant 2: ['2', '0', '2']
  //   variant 3: ['3', '1', '3']
  //   variant 4: ['4', '2', '4']
  //   Even better, swap which pair starts as size 3 vs size 2 on variant >= 5 so there are 10+ completely distinct sequences!
  const swapOrder = variant >= 5;
  const bigRoot = swapOrder ? rot(3) : rot(0);
  const bigChild1 = swapOrder ? rot(4) : rot(1);
  const bigChild2 = swapOrder ? rot(2) : rot(2);
  const smallRoot = swapOrder ? rot(0) : rot(3);
  const smallLeaf = swapOrder ? rot(1) : rot(4);

  const p0 = [-1, -1, -1, -1, -1];
  p0[bigRoot] = -3;
  p0[bigChild1] = bigRoot;
  p0[bigChild2] = bigRoot;
  p0[smallRoot] = -2;
  p0[smallLeaf] = smallRoot;

  const p1 = [...p0];
  p1[bigRoot] = -5;
  p1[smallRoot] = bigRoot;

  const p2 = [...p1];
  p2[smallLeaf] = bigRoot;

  const snapshots: UnionFindSnapshot[] = [
    {
      parent: p0,
      highlight: [bigRoot, smallRoot],
      caption: `Two sets: root ${bigRoot} (size 3) and root ${smallRoot} (size 2).`,
    },
    {
      parent: p1,
      highlight: [smallRoot, bigRoot],
      caption: `union(${smallLeaf}, ${bigChild1}): smaller root ${smallRoot} attaches under ${bigRoot} (size 5).`,
    },
    {
      parent: p2,
      highlight: [smallLeaf, bigRoot],
      caption: `find(${smallLeaf}) with path compression: ${smallLeaf} now points directly to root ${bigRoot}.`,
    },
  ];

  const ops = [
    `1. union(${smallLeaf}, ${bigChild1}) by size`,
    `2. find(${smallLeaf}) with path compression`,
  ];

  const allNodes = ['0', '1', '2', '3', '4'];
  const quizChoices = ['Size 2', 'Size 3', 'Size 5'];

  const step0Choices = [String(bigRoot), String(smallRoot), String(smallLeaf)].sort();
  const step1Choices = [String(smallRoot), String(bigRoot), String(bigChild1)].sort();
  const step2Choices = [String(bigRoot), String(smallRoot), String(bigChild2)].sort();

  const steps: Step[] = [
    {
      at: 0,
      token: String(bigRoot),
      title: `union(${smallLeaf}, ${bigChild1}): which root wins?`,
      prompt: `Find the root of ${smallLeaf} (${smallRoot}, size 2) and ${bigChild1} (${bigRoot}, size 3). Under union-by-size, which becomes the parent?`,
      choices: step0Choices,
      answer: step0Choices.indexOf(String(bigRoot)),
      hints: [
        `Compare the sizes stored as negative counts in parent[${bigRoot}] and parent[${smallRoot}].`,
        'Union-by-size attaches the smaller tree under the larger tree’s root.',
      ],
      why: `Root ${bigRoot} has size 3 (parent = -3) vs ${smallRoot}’s size 2 (-2), so ${smallRoot} points to ${bigRoot}.`,
      soloWhy: `In union(${smallLeaf}, ${bigChild1}), root ${bigRoot} has size 3 > 2, so ${bigRoot} becomes the combined root.`,
    },
    {
      at: 1,
      token: String(smallRoot),
      title: `Right after union, what is parent[${smallLeaf}]?`,
      prompt: `Union only links the two roots. Which node does ${smallLeaf} still point to before find runs?`,
      choices: step1Choices,
      answer: step1Choices.indexOf(String(smallRoot)),
      hints: [
        'Did union touch the leaf node directly, or only its root?',
        'Union updates only the smaller root’s parent pointer; leaves underneath stay attached to their old parent.',
      ],
      why: `Union moved root ${smallRoot} under ${bigRoot}, so ${smallLeaf} still points to ${smallRoot} (depth 2).`,
      soloWhy: `Union only re-parents root ${smallRoot}; leaf ${smallLeaf} still points to ${smallRoot} until find runs.`,
    },
    {
      at: 2,
      token: String(bigRoot),
      title: `After find(${smallLeaf}) with path compression, what is parent[${smallLeaf}]?`,
      prompt: `Trace find(${smallLeaf}) up to the root, then rewrite every visited node’s parent pointer on the way back.`,
      choices: step2Choices,
      answer: step2Choices.indexOf(String(bigRoot)),
      hints: [
        `What root does find(${smallLeaf}) return?`,
        'Path compression points every node along the search path directly to the returned root.',
      ],
      why: `find(${smallLeaf}) reaches root ${bigRoot} and compresses the path so parent[${smallLeaf}] becomes ${bigRoot}.`,
      soloWhy: `Path compression in find(${smallLeaf}) rewrites parent[${smallLeaf}] directly to root ${bigRoot}.`,
    },
  ];

  return {
    topic: 'unionfind',
    snapshots,
    operations: ops,
    goal: `union(${smallLeaf}, ${bigChild1}) → find(${smallLeaf})`,
    description:
      `Disjoint sets over nodes 0–4. parent[] = [${p0.join(', ')}]. Negative values store −size of each root’s tree.`,
    quiz: {
      title: `How many nodes are in ${bigChild1}’s set?`,
      prompt: `Follow parent[${bigChild1}] to its root and read the negative size stored in parent[root].`,
      choices: quizChoices,
      answer: 1,
      hints: [
        `parent[${bigChild1}] is ${bigRoot}. What is stored at parent[${bigRoot}]?`,
        'In an up-tree array, a root stores −(number of nodes in its set).',
      ],
      why: `${bigChild1} points to root ${bigRoot}, where parent[${bigRoot}] = -3, meaning 3 nodes.`,
    },
    steps,
    tokens: allNodes,
    instructions: `Execute union(${smallLeaf}, ${bigChild1}) by size, then find(${smallLeaf}) with path compression. Enter 3 node IDs: (1) new combined root, (2) parent[${smallLeaf}] right after union, (3) parent[${smallLeaf}] after find.`,
  };
}

// ---------------------------------------------------------------------------
// 4. Binary Min-Heap (Synced Tree + 0-indexed Array · Pop Min & Sift-Down)
// ---------------------------------------------------------------------------

export function buildHeap(variant: number): CommonTask & HeapExerciseData {
  // Deterministic min-heaps of 7 elements before popMin(), designed so removing index 0
  // and moving index 6 to index 0 produces diverse sift-down trajectories (including
  // cases where the smaller child switches sides between level 0 and level 1!).
  const configs: Array<{ popped: number; afterMove: number[] }> = [
    // Right child smaller (8 < 14), then left child smaller (11 < 19): Swap right -> Swap left
    { popped: 4, afterMove: [24, 14, 8, 22, 18, 11, 19] },
    // Left child smaller (7 < 15), then right child smaller (12 < 16): Swap left -> Swap right
    { popped: 3, afterMove: [25, 7, 15, 16, 12, 20, 21] },
    // Left child smaller (9 < 14), then stops at level 1 (13 < 17, 19): Swap left -> Stop
    { popped: 5, afterMove: [13, 9, 14, 17, 19, 22, 25] },
    // Right child smaller (6 < 12), then stops at level 1 (11 < 15, 18): Swap right -> Stop
    { popped: 2, afterMove: [11, 12, 6, 17, 20, 15, 18] },
    // Left child smaller (8 < 16), then left child smaller (10 < 14): Swap left -> Swap left
    { popped: 4, afterMove: [21, 8, 16, 10, 14, 19, 23] },
    // Right child smaller (7 < 13), then right child smaller (9 < 15): Swap right -> Swap right
    { popped: 3, afterMove: [22, 13, 7, 18, 19, 15, 9] },
  ];
  const cfg = configs[variant % configs.length];
  const bump = Math.floor(variant / configs.length) * 3;
  const popped = cfg.popped + bump;
  const initial = cfg.afterMove.map((v) => v + bump);

  // Note: in a real popMin() of a 7-element heap, index 6 moves to index 0, leaving 6 elements (indices 0..5).
  // Wait: let's keep all 7 slots OR 6 slots after pop! Using 6 slots (indices 0..5, where index 2 only has left child 5,
  // or 7 slots where an 8-element heap became 7!) — 7 elements (indices 0..6, full 3-level binary tree)
  // lets BOTH index 1 (children 3, 4) and index 2 (children 5, 6) have TWO children to compare!
  const values = [...initial];
  const snapshots: Array<{ values: number[]; active: number; caption: string }> = [
    {
      values: [...values],
      active: 0,
      caption: `Removed min (${popped}) and moved last leaf (${values[0]}) to index 0. Restore the min-heap.`,
    },
  ];

  const moves = ['Swap left', 'Swap right', 'Stop'];
  const steps: Step[] = [];
  let i = 0;
  while (true) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    if (left >= values.length) break;
    const hasRight = right < values.length;
    const small = hasRight && values[right] < values[left] ? right : left;
    const needsSwap = values[small] < values[i];
    const answer = !needsSwap ? 2 : small === left ? 0 : 1;
    const curVal = values[i];
    const leftVal = values[left];
    const rightVal = hasRight ? values[right] : null;

    steps.push({
      at: i,
      token: moves[answer],
      title: `At index ${i} (value ${curVal}), what is the next sift-down move?`,
      prompt: `Compare ${curVal} with its children at indices ${left} (${leftVal})${hasRight ? ` and ${right} (${rightVal})` : ''}.`,
      choices: [
        `Swap left · ${leftVal}`,
        ...(hasRight ? [`Swap right · ${rightVal}`] : ['Swap right · none']),
        'Stop',
      ],
      answer,
      hints: [
        `Which child of index ${i} holds the smaller value?`,
        'In a min-heap, swap with the smaller child if it is less than the parent; otherwise stop.',
      ],
      why: needsSwap
        ? `${values[small]} is the smaller child and ${values[small]} < ${curVal}, so swap index ${i} with index ${small}.`
        : `${curVal} is already ≤ ${leftVal}${hasRight ? ` and ${rightVal}` : ''}. Min-heap property is restored.`,
    });

    if (!needsSwap) break;
    [values[i], values[small]] = [values[small], values[i]];
    i = small;
    snapshots.push({
      values: [...values],
      active: i,
      caption:
        2 * i + 1 >= values.length
          ? `Swapped ${curVal} to leaf index ${i}. Min-heap restored.`
          : `Swapped to index ${i}. Compare ${curVal} with its new children.`,
    });
    if (2 * i + 1 >= values.length) break;
  }

  // If the last step ended at a leaf without needing a separate Stop step, snapshot is already pushed.
  // If it ended on Stop, push a clean final snapshot highlighting restored state.
  if (steps.at(-1)?.token === 'Stop') {
    snapshots.push({
      values: [...values],
      active: i,
      caption: `Stopped at index ${i} (${values[i]}). Every parent is ≤ its children.`,
    });
  }

  const quizIndex = variant % 2 === 0 ? 1 : 2;
  const quizChoices = [
    `Indices ${2 * quizIndex + 1} and ${2 * quizIndex + 2}`,
    `Indices ${2 * quizIndex} and ${2 * quizIndex + 1}`,
    `Indices ${2 * quizIndex + 2} and ${2 * quizIndex + 3}`,
  ];

  return {
    topic: 'heap',
    snapshots,
    popped,
    goal: `popMin() removed ${popped} · sift down ${initial[0]}`,
    description:
      `0-indexed min-heap after moving ${initial[0]} to index 0: [${initial.join(', ')}].`,
    quiz: {
      title: `Where are the children of index ${quizIndex}?`,
      prompt: `In a 0-indexed binary heap stored in a vector, which array indices hold index ${quizIndex}’s left and right children?`,
      choices: quizChoices,
      answer: 0,
      hints: [
        'Root is at index 0, its children are at 1 and 2.',
        'For any 0-indexed node i, left = 2i + 1 and right = 2i + 2.',
      ],
      why: `2(${quizIndex}) + 1 = ${2 * quizIndex + 1} and 2(${quizIndex}) + 2 = ${2 * quizIndex + 2}.`,
    },
    steps,
    tokens: moves,
    instructions: `Restore the min-heap by sifting ${initial[0]} down from index 0. Enter each swap in order; include Stop only if it stops before reaching a leaf.`,
  };
}
