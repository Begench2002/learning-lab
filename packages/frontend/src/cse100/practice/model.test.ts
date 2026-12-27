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

  it('identifies AVL imbalance shapes and rotations across LL, RR, LR, RL variants', () => {
    expect(exercise('avl', 0).steps.map((s) => s.token)).toEqual(['Left', 'Left', 'Right rotate']);
    expect(exercise('avl', 1).steps.map((s) => s.token)).toEqual(['Right', 'Right', 'Left rotate']);
    expect(exercise('avl', 2).steps.map((s) => s.token)).toEqual(['Left', 'Right', 'Left-Right']);
    expect(exercise('avl', 3).steps.map((s) => s.token)).toEqual(['Right', 'Left', 'Right-Left']);
  });

  it('builds optimal Huffman prefix code lengths for skewed and balanced frequency profiles', () => {
    const skewed = exercise('huffman', 0);
    expect(skewed.steps.map((s) => s.token)).toEqual(['1 bit', '2 bits', '3 bits', '3 bits']);
    const balanced = exercise('huffman', 1);
    expect(balanced.steps.map((s) => s.token)).toEqual(['2 bits', '2 bits', '2 bits', '2 bits']);
  });

  it('tracks union-by-size and path compression in Union-Find', () => {
    const uf = exercise('unionfind', 0);
    expect(uf.steps.map((s) => s.token)).toEqual(['0', '3', '0']);
    if (uf.topic === 'unionfind') {
      expect(uf.snapshots[1].parent[3]).toBe(0);
      expect(uf.snapshots[1].parent[4]).toBe(3);
      expect(uf.snapshots[2].parent[4]).toBe(0);
    }
  });

  it('sifts down to the smaller child in Binary Heap even when the smaller side switches', () => {
    const heap0 = exercise('heap', 0);
    expect(heap0.steps.map((s) => s.token)).toEqual(['Swap right', 'Swap left']);
    const heap2 = exercise('heap', 2);
    expect(heap2.steps.map((s) => s.token)).toEqual(['Swap left', 'Stop']);
    if (heap0.topic === 'heap') {
      const finalValues = heap0.snapshots.at(-1)!.values;
      for (let i = 0; i < finalValues.length; i++) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        if (left < finalValues.length) expect(finalValues[i]).toBeLessThanOrEqual(finalValues[left]);
        if (right < finalValues.length) expect(finalValues[i]).toBeLessThanOrEqual(finalValues[right]);
      }
    }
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
