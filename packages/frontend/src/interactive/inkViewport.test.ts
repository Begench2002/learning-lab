import { expect, it } from 'vitest';
import { inkBounds, inkScale } from './inkViewport';

it('fits saved strokes into a narrower or shorter viewport without stretching or rewriting them', () => {
  const points = [
    { x: 800, y: 400, pressure: 0.7 },
    { x: 998, y: 498, pressure: 0.9 },
  ];
  const bounds = inkBounds([{ tool: 'pen', color: '#111', width: 4, points }]);
  expect(inkScale({ width: 300, height: 360 }, bounds)).toBe(0.3);
  expect(inkScale({ width: 1100, height: 250 }, bounds)).toBe(0.5);
  expect(inkScale({ width: 1100, height: 550 }, bounds)).toBe(1);
  expect(points[1]).toEqual({ x: 998, y: 498, pressure: 0.9 });
  expect(inkScale({ width: 300, height: 360 }, inkBounds([]))).toBe(1);
});
