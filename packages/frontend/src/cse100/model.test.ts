import { expect, it } from 'vitest';
import { buildTree, searchState } from './model';

it('finds any hidden card within three probes', () => {
  const deck = [3, 8, 12, 17, 23, 29, 36];
  for (const target of deck) {
    const path: number[] = [];
    for (let i = 0; i < 3; i++) {
      const { mid } = searchState(deck, target, path);
      if (deck[mid] === target) break;
      path.push(mid);
    }
    expect(path.length).toBeLessThan(3);
  }
});
it('uses actual insertion order and counts the root as level one', () => {
  expect(buildTree([4, 2, 6, 1, 3, 5, 7]).depth).toBe(3);
  expect(buildTree([1, 2, 3, 4, 5, 6, 7]).depth).toBe(7);
  expect(buildTree([4, 7, 5, 6]).nodes.at(-1)).toEqual({ key: 6, parent: 5, level: 4 });
});
