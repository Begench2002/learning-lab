import { describe, expect, it } from 'vitest';
import { safeParseInteractiveSpec } from '@learning-lab/shared';
import { framesFor } from './sorting';

describe('interactive registry and validators', () => {
  it('accepts all six component types', () => {
    const specs = [
      { type: 'binary-converter', id: 'a', bitWidth: 8 },
      {
        type: 'math-graph',
        id: 'b',
        expression: 'amdahl',
        equationLatex: 'S(n)',
        xLabel: 'n',
        yLabel: 'S',
        xMin: 1,
        xMax: 8,
        parameters: [{ key: 'p', label: 'p', min: 0.1, max: 0.9, step: 0.1, default: 0.5 }],
      },
      { type: 'sorting-visualizer', id: 'c', algorithm: 'bubble', initialArray: [3, 1, 2] },
      { type: 'flashcards', id: 'd', cards: [{ id: '1', front: 'अ', meaning: 'a' }] },
      {
        type: 'multiple-choice',
        id: 'e',
        questions: [{ id: 'q', prompt: '2+2?', choices: ['3', '4'], correctIndex: 1, explanation: '4' }],
      },
      { type: 'drawing-canvas', id: 'f', background: 'lined' },
    ];
    for (const spec of specs) {
      expect(safeParseInteractiveSpec(spec).success).toBe(true);
    }
  });

  it('produces sorting frames that end in a sorted array', () => {
    const frames = framesFor('insertion', [3, 1, 2]);
    expect(frames.at(-1)?.array).toEqual([1, 2, 3]);
    expect(frames.length).toBeGreaterThan(1);
  });
});
