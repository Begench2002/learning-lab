import { expect, it } from 'vitest';
import { compileExpression } from './expression';

it('handles parenthesized operands, a spaced arrow, and one trailing semicolon', () => {
  const next = compileExpression(' ((key) < (p -> key)) ? (p->left) : (p->right) ; ');
  expect(next(3, 8)).toBe('left');
  expect(next(6, 3)).toBe('right');
});

it('preserves mistakes for the learner to debug', () => {
  const next = compileExpression('p->key > key ? p->right : p->left');
  expect(next(3, 8)).toBe('right');
  expect(next(6, 3)).toBe('left');
});

it('handles nested ternaries in both branches and integer comparisons', () => {
  const next = compileExpression(
    'key <= -2 ? p->key != 0 ? p : nullptr : (key >= 2 ? p->right : p->left)',
  );
  expect(next(-2, 1)).toBe('stay');
  expect(next(-3, 0)).toBe('null');
  expect(next(2, 4)).toBe('right');
  expect(next(1, 4)).toBe('left');
  expect(compileExpression('8 == p->key ? p : nullptr')(2, 8)).toBe('stay');
});

it.each([
  ['p', 'stay'],
  ['nullptr;', 'null'],
  ['(p->left)', 'left'],
  ['p->right', 'right'],
])('allows a single pointer %s', (source, expected) => {
  expect(compileExpression(source)(1, 3)).toBe(expected);
});

it.each([
  '',
  'p = p->right',
  'key < p->key',
  'key ? p : p',
  'p.left',
  'p->value',
  'p->key',
  'key < p ? p : p',
  'key == 1 ? p->key : p',
  'key > 2 ? p',
  '(p->left',
  'p->left)',
  'p->left;;',
  'p; alert(1)',
  'p->left /* comment */',
  'key > 2 ? p :',
  'key > 012 ? p : p',
  'key = 2 ? p : p',
  '('.repeat(513),
])('rejects invalid or unsupported source %s before execution', (source) => {
  expect(() => compileExpression(source)).toThrow(SyntaxError);
});
