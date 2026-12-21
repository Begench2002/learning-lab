import { expect, it } from 'vitest';
import { traces } from './traces';

it('finds every target in both representations', () => {
  for (const lab of [0, 1, 2]) {
    for (let key = 1; key <= (lab ? 7 : 15); key++) {
      for (const path of traces(lab, key)) expect(path.at(-1)).toBe(key);
    }
  }
});
it('distinguishes visits from pointer hops and handles different tree shapes', () => {
  expect(traces(0, 15)[1]).toEqual([8, 12, 14, 15]);
  expect(traces(1, 6)).toEqual([[6], [1, 2, 3, 4, 5, 6]]);
  expect(traces(2, 1)).toEqual([[4, 2, 1], [1]]);
  expect(traces(2, 5)[0]).toEqual([4, 6, 5]);
});
