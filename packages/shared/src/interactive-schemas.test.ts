import { describe, expect, it } from 'vitest';
import {
  parseInteractiveSpec,
  safeParseInteractiveSpec,
  validateInteractiveMap,
} from './interactive-schemas.js';
import { sampleWorkspaces } from './samples/index.js';
import { workspaceSchema } from './workspace-schema.js';

describe('interactive component registry validators', () => {
  it('accepts a valid binary converter spec', () => {
    const spec = parseInteractiveSpec({
      type: 'binary-converter',
      id: 'bin-1',
      bitWidth: 8,
      initialValue: 5,
    });
    expect(spec.type).toBe('binary-converter');
  });

  it('rejects unknown component types and arbitrary scripts', () => {
    const result = safeParseInteractiveSpec({
      type: 'custom-js',
      id: 'evil',
      code: 'alert(1)',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a multiple-choice question with an out-of-range answer', () => {
    const result = safeParseInteractiveSpec({
      type: 'multiple-choice',
      id: 'quiz',
      questions: [
        {
          id: 'q1',
          prompt: 'Pick one',
          choices: ['a', 'b'],
          correctIndex: 4,
          explanation: 'nope',
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('validates every sample workspace and its interactives', () => {
    for (const workspace of sampleWorkspaces) {
      const parsed = workspaceSchema.safeParse(workspace);
      expect(parsed.success).toBe(true);
      const { errors } = validateInteractiveMap(workspace.interactives);
      expect(errors).toEqual([]);
    }
  });
});
