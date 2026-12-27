import { describe, expect, it } from 'vitest';
import { exercise, freshCase, gradeSolo, topics } from './model';
import { checkRepair, repairs } from './repair';

describe('CSE 100 practice traces', () => {
  it('distinguishes left and right at a leaf even when both are null', () => {
    const task = exercise('tree');
    expect(task.steps.map((s) => s.token)).toEqual(['Left', 'Right', 'Left']);
    expect(gradeSolo(task, ['Left', 'Right', 'Right'])).toMatchObject({ correct: false, index: 2 });
    expect(gradeSolo(task, ['Left', 'Right'])).toMatchObject({ correct: false, index: 2 });
    expect(gradeSolo(task, ['Left', 'Right', 'Left', 'Found'])).toMatchObject({
      correct: false,
      index: 3,
    });
    expect(gradeSolo(task, ['Left', 'Right', 'Left']).correct).toBe(true);
  });

  it('skips a tombstone and wraps around before finding the key', () => {
    const task = exercise('hash');
    expect(task.steps.map((s) => s.token)).toEqual(['5', '6', '0']);
    expect(task.steps.map((s) => s.choices[s.answer])).toEqual([
      'Keep probing',
      'Keep probing',
      'Found',
    ]);
  });

  it('updates tentative times on a cheaper indirect path', () => {
    const task = exercise('graph');
    expect(task.steps.map((s) => s.token)).toEqual(['S', 'B', 'A', 'T']);
    expect(task.steps[2].before).toContain('A 3');
    expect(task.steps[3].after).toContain('T 6');
  });

  for (const topic of topics) {
    it(`provides a different answer for the next ${topic} case`, () => {
      const first = exercise(topic);
      const next = freshCase(first);
      const third = freshCase(first, next);
      const sequence = (task: typeof first) => task.steps.map((s) => s.token);
      expect(sequence(next)).not.toEqual(sequence(first));
      expect(sequence(third)).not.toEqual(sequence(next));
      expect(sequence(third)).not.toEqual(sequence(first));
    });

    it(`checks every combination of ${topic} edits on multiple inputs`, () => {
      for (let variant = 0; variant <= 12; variant++) {
        const task = exercise(topic, variant);
        const [first, second] = repairs[topic].fields;
        first.options.forEach((_, i) =>
          second.options.forEach((_, j) => {
            const result = checkRepair(task, [i, j]);
            const correct = i === (topic === 'tree' ? 0 : 1) && j === 1;
            expect(result.passed === result.total).toBe(correct);
            expect(Boolean(result.failure)).toBe(!correct);
          }),
        );
      }
    });
  }
});
