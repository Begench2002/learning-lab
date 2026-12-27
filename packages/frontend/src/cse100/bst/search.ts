import { compileExpression } from './expression';
import type { Context } from './tutor';

export type Move = NonNullable<Context['actual']>;
export type TreeNode = {
  key: number;
  left: number | null;
  right: number | null;
  x: number;
  y: number;
};
export const tree: TreeNode[] = [
  { key: 8, left: 3, right: 10, x: 50, y: 13 },
  { key: 3, left: 1, right: 6, x: 25, y: 37 },
  { key: 10, left: null, right: 14, x: 75, y: 37 },
  { key: 1, left: null, right: null, x: 10, y: 61 },
  { key: 6, left: 4, right: 7, x: 40, y: 61 },
  { key: 14, left: null, right: null, x: 90, y: 61 },
  { key: 4, left: null, right: null, x: 28, y: 85 },
  { key: 7, left: null, right: null, x: 52, y: 85 },
];
export const cases = [
  { name: 'Two turns', target: 7 },
  { name: 'Root', target: 8 },
  { name: 'Left edge', target: 1 },
  { name: 'Right edge', target: 14 },
  { name: 'Missing', target: 5 },
  { name: 'Empty', target: 7, empty: true },
];
export const describeTree = tree
  .map((n) => n.key + ' → (' + (n.left ?? 'null') + ', ' + (n.right ?? 'null') + ')')
  .join(', ');
export function lookup(key: number | null) {
  return tree.find((n) => n.key === key);
}
export function direction(key: number, node: number) {
  return key < node ? 'left' : 'right';
}
export function route(target: number, empty = false) {
  const path: number[] = [];
  let n = empty ? undefined : tree[0];
  while (n) {
    path.push(n.key);
    if (n.key === target) break;
    n = lookup(n[direction(target, n.key)]);
  }
  return path;
}
export type Frame = {
  node: number | null;
  move: Move | null;
  dest: number | null;
  wrong: boolean;
  detail: string;
  comparisons?: string[];
};
export function runCase(choose: ReturnType<typeof compileExpression>, target: number, empty = false) {
  const frames: Frame[] = [];
  let current = empty ? undefined : tree[0];
  while (current && current.key !== target) {
    const { key } = current;
    const comparisons: string[] = [];
    const move = choose(target, key, comparisons);
    const dest = move === 'stay' ? key : move === 'null' ? null : current[move];
    const expected = direction(target, key);
    // The current rubric compares destinations. Both links at a leaf can be null.
    const wrong = dest !== current[expected];
    const detail =
      move === 'stay'
        ? 'p never moves. The loop would repeat at ' + key + '.'
        : move === 'null'
          ? 'You return an empty pointer without following a child at ' + key + '.'
          : 'At ' + key + ', your expression goes ' + move + ' to ' + (dest ?? 'nullptr') + '.';
    frames.push({ node: key, move, dest, wrong, detail, comparisons });
    if (move === 'stay') break;
    current = lookup(dest);
  }
  if (!current || current.key === target) {
    const value = current?.key ?? null;
    frames.push({
      node: value,
      move: null,
      dest: null,
      wrong: false,
      detail:
        value === null
          ? 'p is null, so the loop stops.'
          : 'p points to ' + value + '. The key matches, so the loop stops.',
    });
  }
  const firstError = frames.findIndex((f) => f.wrong);
  return { frames, firstError, passed: firstError === -1, target, empty };
}
export function evaluate(source: string) {
  const choose = compileExpression(source);
  return cases.map((c) => runCase(choose, c.target, c.empty));
}
export type Run = ReturnType<typeof evaluate>;
export const starter = 'key < p->key ? p->left : p->left';
export const practiceTarget = 7;
export const transferTarget = 13;
