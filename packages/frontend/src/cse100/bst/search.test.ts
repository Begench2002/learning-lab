import { it, expect } from 'vitest';
import { starter, evaluate, route } from './search';
it('replays both the first wrong branch and the actual remainder of the trace', () => {
  const run = evaluate(starter)[0];
  expect(run.firstError).toBe(1);
  expect(run.frames.map((f) => f.node)).toEqual([8, 3, 1, null]);
  expect(run.frames[1].dest).toBe(1);
});
it('handles the empty tree and both stopping conditions', () => {
  const results = evaluate('p->key > key ? p->left : p->right');
  expect(results.every((r) => r.passed)).toBe(true);
  expect(results[5].frames.map((f) => f.node)).toEqual([null]);
  expect(results[4].frames.map((f) => f.node)).toEqual([...route(5), null]);
  expect(results[1].frames.map((f) => f.node)).toEqual([8]);
});
it('rejects an accidental null and stops a stationary loop', () => {
  expect(evaluate('nullptr')[4].passed).toBe(false);
  expect(evaluate('p')[0].frames.length).toBe(1);
  expect(route(7)).toEqual([8, 3, 6, 7]);
});
